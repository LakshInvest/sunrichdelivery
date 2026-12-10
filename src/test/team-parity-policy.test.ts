import { describe, expect, it } from "vitest";
import { canModuleWrite, customerPayload, csvText, receiptAllocation } from "@/team/parity-policy";
import { mayOpenTeamPath } from "@/team/policy";
import { allocationStockSufficient, dispatchEditable } from "@/team/workflow-policy";
describe("Mobile Command Center authorization",()=>{
  it("requires both the customer edit tab and the existing action permission",()=>{
    expect(canModuleWrite({customers:"view"},["customers:edit"],"customers","customers:edit")).toBe(false);
    expect(canModuleWrite({customers:"edit"},[],"customers","customers:edit")).toBe(false);
    expect(canModuleWrite({customers:"edit"},["customers:edit"],"customers","customers:edit")).toBe(true);
  });
  it("lets Finance reach receipts without granting access to the Bills tab",()=>{
    expect(mayOpenTeamPath("/receipts/receipt-1","FINANCE",["FINANCE"],{finance:"edit",bills:"hidden"})).toBe(true);
    expect(mayOpenTeamPath("/bills/invoice-1","FINANCE",["FINANCE"],{finance:"edit",bills:"hidden"})).toBe(false);
  });
  it("blocks direct visits to hidden customer tasks and report details",()=>{
    expect(mayOpenTeamPath("/customer-work/customer-1/edit","DIRECTOR",["DIRECTOR"],{customers:"hidden"})).toBe(false);
    expect(mayOpenTeamPath("/reports/sales_register","DIRECTOR",["DIRECTOR"],{reports:"hidden"})).toBe(false);
  });
});
describe("Receipt allocation contract",()=>{
  const bills=[{ref_id:"bill-1",kind:"invoice",balance:100},{ref_id:"opening-1",kind:"opening",balance:50}];
  it("uses invoice_id and opening_id exactly as CC does",()=>{
    expect(receiptAllocation(bills,{"bill-1":"70","opening-1":"30"},100)).toEqual({valid:true,total:100,allocations:[{invoice_id:"bill-1",amount:70},{opening_id:"opening-1",amount:30}]});
  });
  it("rejects allocations exceeding the available receipt amount",()=>{
    expect(receiptAllocation(bills,{"bill-1":"80","opening-1":"30"},100).valid).toBe(false);
  });
  it("rejects allocations exceeding one bill balance",()=>{
    expect(receiptAllocation(bills,{"opening-1":"51"},100).valid).toBe(false);
  });
  it("rejects unknown, negative and non-finite allocation values",()=>{
    const drafts: Record<string,string>[] = [{unknown:"1"},{"bill-1":"-1"},{"bill-1":"Infinity"},{"bill-1":"invalid"}];
    for(const draft of drafts)expect(receiptAllocation(bills,draft,100).valid).toBe(false);
  });
  it("preserves an explicit empty allocation list for on-account receipts",()=>{
    expect(receiptAllocation(bills,{},100)).toEqual({valid:true,total:0,allocations:[]});
  });
});
describe("Allocation and dispatch safety",()=>{
  const lines=[{id:"paid",product_id:"product-1"},{id:"free",product_id:"product-1"}];
  it("sums paid and free lines before checking plant stock",()=>{
    const splits=[{line_id:"paid",unit_id:"plant-1",qty:8},{line_id:"free",unit_id:"plant-1",qty:3}];
    expect(allocationStockSufficient(lines,splits,[{unit_id:"plant-1",products:[{product_id:"product-1",free:10}]}])).toBe(false);
    expect(allocationStockSufficient(lines,splits,[{unit_id:"plant-1",products:[{product_id:"product-1",free:11}]}])).toBe(true);
  });
  it("does not offer dispatch before allocation or after gate-out",()=>{
    expect(dispatchEditable("quote_requested",false)).toBe(false);
    expect(dispatchEditable("allocated",false)).toBe(true);
    expect(dispatchEditable("dispatched",true)).toBe(false);
    expect(dispatchEditable("delivered",false)).toBe(false);
  });
});
describe("Customer and exports",()=>{
  it("normalizes Indian mobile numbers while preserving required customer fields",()=>{
    const result=customerPayload({mobile:"+91 98765 43210",contact_name:" Customer ",address_line1:" Address "});
    expect(result.mobile).toBe("+919876543210");expect(result.contact_name).toBe("Customer");expect(result.address_line1).toBe("Address");
  });
  it("rejects invalid customer input before any write",()=>{
    expect(()=>customerPayload({mobile:"123",contact_name:"Customer",address_line1:"Address"})).toThrow();
    expect(()=>customerPayload({mobile:"9876543210",contact_name:"",address_line1:"Address"})).toThrow();
  });
  it("escapes CSV data and prevents spreadsheet formula execution",()=>{
    expect(csvText([{name:'A,"B"',reference:'=1+1'}],["name","reference"])).toBe('"name","reference"\r\n"A,""B""","\'=1+1"');
  });
});