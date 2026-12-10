import type { Lang } from "@/lib/l10n";
import { localized } from "@/team/format";

export type ProductCategory = { id: string; code: string; name: string; name_hi: string | null; name_mr: string | null };
type Categorized = { category_id: string | null; category_code: string | null };
export function categoryKey(product: Categorized): string { return product.category_id || product.category_code || "uncategorized"; }
export function catalogueFilters(products: Categorized[], categories: ProductCategory[], lang: Lang, fallback: string) {
  const keys = [...new Set(products.map(categoryKey))];
  return keys.map((value) => {
    const category = categories.find((row) => row.id === value || row.code === value);
    return { value, label: category ? localized(category.name, category.name_hi, category.name_mr, lang) : fallback };
  });
}