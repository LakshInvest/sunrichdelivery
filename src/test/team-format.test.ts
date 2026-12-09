import { describe, expect, it } from "vitest";
import { boxLabel, dateIN, money, monthRange, packLine, timeIN } from "@/team/format";

describe("Sunrich Team Indian formats", () => {
  it("groups money in Indian digits with a rupee sign", () => expect(money(123456)).toBe("₹ 1,23,456"));
  it("uses dd-MM-yyyy and 12-hour IST", () => {
    expect(dateIN("2026-12-09T18:40:00Z")).toBe("10-12-2026");
    expect(timeIN("2026-12-09T18:40:00Z")).toMatch(/12:10\s*am/i);
  });
  it("uses IST month boundaries rather than the browser timezone", () => {
    expect(monthRange("lastMonth", "2026-01-01")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
  });
  it("always uses box units and the full pack line", () => {
    expect(boxLabel(1, "en")).toBe("1 box");
    expect(boxLabel(5, "en")).toBe("5 boxes");
    expect(packLine(null, 24, 500)).toBe("Pack of 24 × 500 ml");
    expect(packLine("Pack of 48 · 200 ml", null, null)).toBe("Pack of 48 × 200 ml");
  });
});
