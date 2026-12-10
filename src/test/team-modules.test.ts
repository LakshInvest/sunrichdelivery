import { expect, it } from "vitest";
import { availableModules } from "@/team/modules";
import { mayOpenTeamPath } from "@/team/policy";
it("shows only modules enabled by the actual CC tabs", () => {
  expect(availableModules({ bills: "view", customers: "hidden", tickets: "edit" }).map((module) => module.key)).toEqual(["bills", "receipts", "tickets"]);
});
it("blocks direct visits to hidden modules even for a Manager role area", () => {
  expect(mayOpenTeamPath("/reports", "DIRECTOR", ["DIRECTOR"], { reports: "hidden" })).toBe(false);
  expect(mayOpenTeamPath("/tickets/ticket-1", "FINANCE", ["FINANCE"], { tickets: "view" })).toBe(true);
  expect(mayOpenTeamPath("/bills", "FINANCE", ["FINANCE"], { bills: "view" })).toBe(true);
});
