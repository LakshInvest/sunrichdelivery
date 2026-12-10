import { expect, it } from "vitest";
import { gstActions } from "@/team/gst-policy";
it("requires existing GST creation rights and never generates a cancelled invoice",()=>{
  const bill={status:"issued",customer_gstin:"27ABCDE1234F1Z5",einv_status:"none",ewb_status:"none"};
  expect(gstActions(bill,{create:false,approve:false}).generate).toBe(false);
  expect(gstActions(bill,{create:true,approve:false}).generate).toBe(true);
  expect(gstActions({...bill,status:"cancelled"},{create:true,approve:true}).generate).toBe(false);
});
it("keeps the existing 24-hour e-invoice cancellation window",()=>{
  const ack=Date.parse("2026-12-10T00:00:00Z");const bill={einv_status:"generated",ack_date:"2026-12-10T00:00:00Z"};
  expect(gstActions(bill,{create:false,approve:true},ack+23*3600_000).cancel).toBe(true);
  expect(gstActions(bill,{create:false,approve:true},ack+24*3600_000).cancel).toBe(false);
  expect(gstActions(bill,{create:false,approve:false},ack+3600_000).cancel).toBe(false);
});