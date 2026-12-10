import { expect, it } from "vitest";
import { canDecideFinance, canRecordReceipt } from "@/team/policy";
it("separates receipt creation from payment approval", () => {
  expect(canRecordReceipt({ finance: "edit" }, ["finance:create"])).toBe(true);
  expect(canDecideFinance({ finance: "edit" }, ["finance:create"])).toBe(false);
  expect(canDecideFinance({ finance: "edit" }, ["finance:approve"])).toBe(true);
  expect(canRecordReceipt({ finance: "edit" }, ["finance:approve"])).toBe(false);
});
it("never permits financial writes through a view-only tab", () => {
  expect(canRecordReceipt({ finance: "view" }, ["finance:create"])).toBe(false);
  expect(canDecideFinance({ finance: "view" }, ["finance:approve"])).toBe(false);
});
