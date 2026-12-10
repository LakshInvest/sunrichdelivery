import { describe, expect, it } from "vitest";
import { allocationComplete, allocationParts, financeDecisionArgs, shipmentValid } from "@/team/workflow-policy";
describe("Command Center workflow contracts", () => {
  it("aggregates repeated allocation rows for the same plant and line", () => {
    expect(allocationParts([{ line_id: "line-1", unit_id: "plant-1", qty: 3 }, { line_id: "line-1", unit_id: "plant-1", qty: 2 }])).toEqual([{ unit_id: "plant-1", lines: [{ line_id: "line-1", qty: 5 }] }]);
  });
  it("rejects incomplete or unknown allocation lines", () => {
    expect(allocationComplete([{ id: "line-1", qty: 5 }], [{ line_id: "line-1", unit_id: "plant-1", qty: 4 }])).toBe(false);
    expect(allocationComplete([{ id: "line-1", qty: 5 }], [{ line_id: "line-1", unit_id: "plant-1", qty: 5 }, { line_id: "unknown", unit_id: "plant-1", qty: 1 }])).toBe(false);
  });
  it("permits omitted vehicle details only for pickup, like Command Center", () => {
    expect(shipmentValid(true, { vehicle_no: "", driver_mobile: "" })).toBe(true);
    expect(shipmentValid(false, { vehicle_no: "", driver_mobile: "" })).toBe(false);
    expect(shipmentValid(true, { vehicle_no: "BAD-VEHICLE", driver_mobile: "" })).toBe(false);
  });
  it("uses the existing CC finance decision arguments with bank and reference", () => {
    expect(financeDecisionArgs("order-1", true, "bank-1", " UTR001 ", "")).toEqual({ p_order_id: "order-1", p_approve: true, p_bank_account_id: "bank-1", p_reference: "UTR001" });
  });
  it("keeps rejection reason and clears approval-only details", () => {
    expect(financeDecisionArgs("order-1", false, "bank-1", "UTR001", " Wrong amount ")).toEqual({ p_order_id: "order-1", p_approve: false, p_bank_account_id: null, p_reference: null, p_reason: "Wrong amount" });
  });
});
