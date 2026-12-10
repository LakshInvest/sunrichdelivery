import { expect, it } from "vitest";
import { independentProofAction, proofRights, shipmentTransporterEdit } from "@/team/proof-policy";
import { canBulkDispatch, dispatchPayload, type DispatchFields } from "@/team/bulk-dispatch-policy";
import { canWritePrices, effectiveRate, pricePayload } from "@/team/price-policy";
import { canReadTransporters, canWriteTransporters, transporterPayload } from "@/team/transporter-policy";
import { mayOpenTeamPath } from "@/team/policy";

it("makes a pending proof actionable when its linked order is already approved", () => {
  expect(independentProofAction("pending", "approved")).toBe(true);
  expect(independentProofAction("pending", "payment_submitted")).toBe(false);
  expect(independentProofAction("verified", "approved")).toBe(false);
});
it("separates proof verification rights from order approval rights", () => {
  expect(proofRights({ finance: "edit" }, ["finance:create"])).toEqual({ verify: true, reject: true });
  expect(proofRights({ finance: "edit" }, ["finance:approve"])).toEqual({ verify: false, reject: false });
  expect(proofRights({ finance: "edit" }, ["credit:approve"])).toEqual({ verify: false, reject: true });
  expect(proofRights({ finance: "view" }, ["finance:edit"])).toEqual({ verify: false, reject: false });
});
it("clears stale transporter identity whenever a manual name is entered", () => {
  expect(shipmentTransporterEdit("New carrier")).toEqual({ transporter_name: "New carrier", transporter_id: null });
});
const fields: DispatchFields = { unit_id: "outlet-1", vehicle_id: null, vehicle_no: " mh24qa0001 ", driver_user_id: "driver-1", driver_name: " Driver One ", driver_mobile: "", transporter_id: "carrier-1", lr_no: " " };
it("preserves the CC bulk transaction shape instead of dispatching orders in a loop", () => {
  expect(dispatchPayload(["order-1", "order-2"], fields)).toEqual({ p_order_ids: ["order-1", "order-2"], p: { ...fields, driver_name: "Driver One", vehicle_no: "MH24QA0001", driver_mobile: null, lr_no: null } });
});
it("bulk dispatch requires create permission and editable dispatch access", () => {
  expect(canBulkDispatch({ dispatch: "edit" }, ["dispatch:create"])).toBe(true);
  expect(canBulkDispatch({ dispatch: "edit" }, ["dispatch:edit"])).toBe(false);
  expect(canBulkDispatch({ dispatch: "view" }, ["dispatch:create"])).toBe(false);
});
it("rejects invalid bulk driver and outlet inputs before the existing RPC", () => {
  expect(() => dispatchPayload([], fields)).toThrow("Choose at least one order");
  expect(() => dispatchPayload(["order-1"], { ...fields, unit_id: "" })).toThrow("Choose a dispatch outlet");
  expect(() => dispatchPayload(["order-1"], { ...fields, driver_mobile: "123" })).toThrow("10 digits");
});
const rate = { plan: "plan-1", product: "product-1", price: "100", date: "2026-12-10", note: " Updated cost ", city: "", zone: "" };
it("inserts effective-dated prices without overwriting historical rows", () => {
  expect(pricePayload(rate, 120)).toEqual({ price_plan_id: "plan-1", product_id: "product-1", price: 100, valid_from: "2026-12-10", valid_to: null, city_id: null, zone_id: null, change_note: "Updated cost" });
});
it("requires a price reason, valid calendar date and MRP bound", () => {
  expect(() => pricePayload({ ...rate, note: " " }, 120)).toThrow("reason");
  expect(() => pricePayload({ ...rate, date: "2026-02-30" }, 120)).toThrow("date");
  expect(() => pricePayload({ ...rate, price: "121" }, 120)).toThrow("MRP");
});
it("keeps geographic price scopes and effective dates separate", () => {
  const rows = [
    { product_id: "p", city_id: null, zone_id: null, valid_from: "2026-01-01", valid_to: null, price: 80 },
    { product_id: "p", city_id: "city-1", zone_id: null, valid_from: "2026-01-01", valid_to: null, price: 70 },
    { product_id: "p", city_id: null, zone_id: null, valid_from: "2027-01-01", valid_to: null, price: 90 },
  ];
  expect(effectiveRate(rows, "p", "2026-12-10", "", "")?.["price"]).toBe(80);
  expect(effectiveRate(rows, "p", "2026-12-10", "city-1", "")?.["price"]).toBe(70);
  expect(() => pricePayload({ ...rate, city: "c", zone: "z" }, 120)).toThrow("either");
});
it("requires product-price permission rather than a Manager role name", () => {
  expect(canWritePrices({ prices: "edit" }, ["prices:edit"])).toBe(true);
  expect(canWritePrices({ prices: "view" }, ["prices:edit"])).toBe(false);
  expect(mayOpenTeamPath("/prices", "DIRECTOR", ["DIRECTOR"], { prices: "hidden" })).toBe(false);
});
it("permits transport partner work through authorized allocation or dispatch, never view-only", () => {
  expect(canReadTransporters({ allocation: "view" })).toBe(true);
  expect(canWriteTransporters({ allocation: "edit" }, ["allocation:edit"])).toBe(true);
  expect(canWriteTransporters({ dispatch: "view" }, ["dispatch:edit"])).toBe(false);
  expect(mayOpenTeamPath("/transporters/new", "DIRECTOR", ["DIRECTOR"], {})).toBe(false);
});
it("normalizes transporter contact and rejects invalid tax IDs", () => {
  const form = { name: " Carrier ", transporter_id: "", contact_name: "", mobile: "+91 98765 43210", city: " Latur ", is_active: true };
  expect(transporterPayload(form, "company-1")).toEqual({ company_id: "company-1", name: "Carrier", transporter_id: null, contact_name: null, mobile: "9876543210", city: "Latur", is_active: true });
  expect(() => transporterPayload({ ...form, transporter_id: "INVALID" }, "company-1")).toThrow("GSTIN");
});