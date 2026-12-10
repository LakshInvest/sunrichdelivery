import { describe, expect, it } from "vitest";
import { availableAreas, canEditArea, canWorkArea, mayOpenTeamPath, preferredArea, thirdTab, workPath } from "@/team/policy";

describe("Sunrich Team role policy", () => {
  it("shows only the salesman's own sales area and store tab", () => {
    const areas = availableAreas({ roles: ["SALESMAN"], permissions: [], tabs: {}, isSales: true });
    expect(areas).toEqual(["SALESMAN"]);
    expect(thirdTab("SALESMAN")).toBe("stores");
  });

  it("uses Command Center tab access rather than a role-name bypass", () => {
    const areas = availableAreas({ roles: ["STAFF"], permissions: ["finance:view"], tabs: { finance: "view" } });
    expect(areas).toEqual(["FINANCE"]);
    expect(workPath("FINANCE")).toBe("/work");
  });

  it("never grants office areas solely from Manager or Finance role names", () => {
    expect(availableAreas({ roles: ["ADMIN", "FINANCE"], permissions: ["finance:view"], tabs: { finance: "hidden" } })).toEqual([]);
  });
  it("does not treat a broad sales identity as Salesman access", () => {
    expect(availableAreas({ roles: ["FINANCE"], permissions: ["finance:view"], tabs: { finance: "view" }, isSales: true })).toEqual(["FINANCE"]);
  });
  it("gives an OUTLET only its actually configured dispatch and stock tabs", () => {
    expect(availableAreas({ roles: ["OUTLET"], permissions: [], tabs: { dispatch: "edit", stock: "view", sales: "hidden" } })).toEqual(["DISPATCH", "STOCK"]);
  });
  it("keeps legacy driver and guard work available only through actual assignments", () => {
    expect(availableAreas({ roles: ["DRIVER", "LOADER", "SECURITY"], permissions: [], tabs: {} })).toEqual(["SECURITY", "DRIVER", "LOADER"]);
    expect(workPath("DRIVER")).toBe("/driver");
    expect(workPath("SECURITY")).toBe("/security");
  });
  it("requires edit-level tab access and a business permission to change Finance records", () => {
    expect(canWorkArea("FINANCE", { finance: "view" }, ["finance:approve"])).toBe(false);
    expect(canWorkArea("FINANCE", { finance: "edit" }, [])).toBe(false);
    expect(canWorkArea("FINANCE", { finance: "edit" }, ["finance:approve"])).toBe(true);
    expect(canEditArea("FINANCE", [], ["ADMIN", "FINANCE"])).toBe(false);
  });
  it("does not allow Finance-only users to open ordering, stock or driver workflows", () => {
    expect(mayOpenTeamPath("/new-order/catalogue", "FINANCE", ["FINANCE"])).toBe(false);
    expect(mayOpenTeamPath("/stores", "FINANCE", ["FINANCE"])).toBe(false);
    expect(mayOpenTeamPath("/stock", "FINANCE", ["FINANCE"])).toBe(false);
    expect(mayOpenTeamPath("/driver/trip-1", "FINANCE", ["FINANCE"])).toBe(false);
    expect(mayOpenTeamPath("/payments/proof-1", "FINANCE", ["FINANCE"], { finance: "view" })).toBe(true);
  });

  it("remembers a valid area and falls back to the first allowed area", () => {
    expect(preferredArea(["SALES", "FINANCE"], "FINANCE")).toBe("FINANCE");
    expect(preferredArea(["SALES", "FINANCE"], "DRIVER")).toBe("SALES");
    expect(preferredArea([], "SALES")).toBeNull();
  });
});

it("defaults to the authorized Director dashboard when no area is saved", () => {
  expect(preferredArea(["SALES", "DIRECTOR"], null)).toBe("DIRECTOR");
  expect(preferredArea(["SALES", "DIRECTOR"], "SALES")).toBe("SALES");
});
