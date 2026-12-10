import { describe, expect, it } from "vitest";
import { catalogueFilters, categoryKey } from "@/team/catalogue";
const bottleId = "bb272f77-7079-48ee-9bac-6fdb5c30d40c";
const categories = [{ id: bottleId, code: "BOTTLE", name: "Bottles", name_hi: "बोतलें", name_mr: "बाटल्या" }, { id: "jar-id", code: "JAR", name: "Jars", name_hi: null, name_mr: null }];
describe("Database catalogue categories", () => {
  it("resolves the product foreign key to its category name, not its UUID", () => {
    expect(catalogueFilters([{ category_id: bottleId, category_code: "BOTTLE" }], categories, "en", "Other")).toEqual([{ value: bottleId, label: "Bottles" }]);
  });
  it("preserves category membership independently of translated labels", () => {
    const products = [{ category_id: bottleId, category_code: "BOTTLE" }, { category_id: "jar-id", category_code: "JAR" }];
    expect(catalogueFilters(products, categories, "hi", "Other")[0]?.label).toBe("बोतलें");
    expect(products.filter((p) => categoryKey(p) === bottleId)).toEqual([products[0]]);
  });
  it("uses the database category code relationship when the foreign key is unavailable", () => {
    expect(catalogueFilters([{ category_id: null, category_code: "JAR" }], categories, "en", "Other")).toEqual([{ value: "JAR", label: "Jars" }]);
  });
  it("never exposes an unresolved category ID as a visible label", () => {
    expect(catalogueFilters([{ category_id: bottleId, category_code: null }], [], "en", "Other")[0]?.label).toBe("Other");
  });
});
