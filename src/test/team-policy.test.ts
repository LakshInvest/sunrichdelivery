import { describe, expect, it } from "vitest";
import { availableAreas, preferredArea, thirdTab, workPath } from "@/team/policy";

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

  it("gives a manager every office work queue but no legacy trips without those roles", () => {
    const areas = availableAreas({ roles: ["ADMIN"], permissions: [], tabs: {} });
    expect(areas).toEqual(expect.arrayContaining(["ASM", "SALES", "FINANCE", "ALLOCATION", "DISPATCH", "DELIVERY", "STOCK", "SECURITY", "DIRECTOR"]));
    expect(areas).not.toContain("DRIVER");
    expect(areas).not.toContain("LOADER");
  });

  it("keeps legacy driver and guard navigation only for their roles", () => {
    expect(workPath("DRIVER")).toBe("/driver");
    expect(workPath("SECURITY")).toBe("/security");
    expect(availableAreas({ roles: ["OUTLET"], permissions: [], tabs: {} })).toEqual(["DISPATCH", "STOCK"]);
  });

  it("remembers a valid area and falls back to the first allowed area", () => {
    expect(preferredArea(["SALES", "FINANCE"], "FINANCE")).toBe("FINANCE");
    expect(preferredArea(["SALES", "FINANCE"], "DRIVER")).toBe("SALES");
    expect(preferredArea([], "SALES")).toBeNull();
  });
});
