import { expect, it } from "vitest";
import { availableModules } from "@/team/modules";
import { mayOpenTeamPath } from "@/team/policy";
it("shows only modules enabled by the actual CC tabs", () => {
  expect(availableModules({ bills: "view", customers: "hidden", tickets: "edit" }).map((module) => module.key)).toEqual(["bills", "notes", "receipts", "tickets"]);
});
it("blocks direct visits to hidden modules even for a Manager role area", () => {
  expect(mayOpenTeamPath("/reports", "DIRECTOR", ["DIRECTOR"], { reports: "hidden" })).toBe(false);
  expect(mayOpenTeamPath("/tickets/ticket-1", "FINANCE", ["FINANCE"], { tickets: "view" })).toBe(true);
  expect(mayOpenTeamPath("/bills", "FINANCE", ["FINANCE"], { bills: "view" })).toBe(true);
});
it("exposes receipt and reconciliation work through an authorized Finance tab", () => {
  expect(availableModules({ finance: "edit", bills: "hidden" }).map((module) => module.key)).toEqual(["receipts", "reconciliation", "bank-statements", "cash", "cheques", "tally", "outstanding", "opening-balances", "opening-import"]);
});
