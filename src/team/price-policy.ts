import type { Tabs } from "@/team/policy";
export function canWritePrices(tabs: Tabs, permissions: string[]) {
  return ["edit", "delete"].includes(tabs["prices"] ?? "") && permissions.includes("prices:edit");
}
export function pricePayload(input: { plan: string; product: string; price: string; date: string; note: string; city: string; zone: string }, mrp: number | null) {
  const price = Number(input.price);
  if (!input.plan || !input.product) throw new Error("Choose a price plan and product.");
  if (!input.price.trim() || !Number.isFinite(price) || price < 0 || (mrp !== null && price > mrp)) throw new Error("Enter a valid rate not above MRP.");
  if (!input.note.trim()) throw new Error("A reason for changing the price is required.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(`${input.date}T12:00:00Z`)) || new Date(`${input.date}T12:00:00Z`).toISOString().slice(0, 10) !== input.date) throw new Error("Choose a valid effective date.");
  if (input.city && input.zone) throw new Error("Choose either a city or a zone override.");
  return { price_plan_id: input.plan, product_id: input.product, price, valid_from: input.date, valid_to: null, city_id: input.city || null, zone_id: input.zone || null, change_note: input.note.trim() };
}
export function effectiveRate(rows: Record<string, unknown>[], product: string, date: string, city: string, zone: string) {
  return rows.filter(row => row["product_id"] === product && (row["city_id"] || "") === city && (row["zone_id"] || "") === zone && String(row["valid_from"]) <= date && (!row["valid_to"] || String(row["valid_to"]) >= date)).sort((a, b) => String(a["valid_from"]).localeCompare(String(b["valid_from"]))).at(-1) ?? null;
}