import { istToday } from "@/lib/ist";
import { asObject, asRows, one, rpc, table } from "@/team/rpc";
import type { WorkArea } from "@/team/policy";

export type OrderLine = {
  id: string;
  product_id: string;
  product_name: string;
  pack_label: string | null;
  qty: number;
  unit_price: number;
  line_total: number;
  discount_amount: number;
  is_free: boolean;
  scheme_info?: unknown;
  sort_order: number;
};

export type TeamOrder = {
  id: string;
  order_no: string;
  customer_id: string;
  customer_name: string | null;
  business_name: string | null;
  customer_mobile: string | null;
  status: string;
  grand_total: number;
  items_total: number;
  scheme_discount: number;
  amount_paid: number;
  payment_method: string | null;
  payment_mode: string;
  delivery_mode: string | null;
  delivery_date: string | null;
  delivery_address_text: string | null;
  delivery_city: string | null;
  created_at: string;
  updated_at: string;
  notes: string | null;
  parent_order_id: string | null;
  unit_id: string | null;
  firm_id: string;
  company_id?: string;
  pod_photo_path?: string | null;
  redeliver_reason?: string | null;
  redeliver_at?: string | null;
  delivered_at?: string | null;
  lines: OrderLine[];
  unit: { name: string; code: string } | null;
  shipment: { vehicle_no: string | null; driver_name: string | null; driver_mobile: string | null; transporter_name: string | null; transporter_id?: string | null; lr_no: string | null } | null;
  invoices: { id: string; invoice_no: string; irn: string | null; eway_bill_no: string | null; created_at?: string; gate_out_at?: string | null; challan_no?: string | null; pdf_path?: string | null }[];
  proofs: PaymentProof[];
};

export type PaymentProof = {
  id: string;
  order_id: string | null;
  customer_id: string;
  amount: number;
  method: string;
  reference: string | null;
  paid_on: string;
  created_at: string;
  screenshot_path: string | null;
  status: string;
  reject_reason?: string | null;
  firm_id?: string | null;
  customer?: { id?: string; business_name: string | null; contact_name: string | null; mobile?: string | null } | null;
  order?: { id: string; order_no: string; business_name: string | null; customer_name: string | null; grand_total: number; payment_method: string | null } | null;
};

export type StoreRow = {
  id: string;
  business_name: string;
  contact_name?: string | null;
  mobile?: string | null;
  customer_code?: string | null;
  city?: string | null;
  outstanding?: number;
  last_order_at?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  landmark?: string | null;
  pincode?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
};

const ORDER_SELECT = "*,lines:order_lines(*),unit:units(name,code),shipment:shipments(*),invoices(id,invoice_no,irn,eway_bill_no,created_at,gate_out_at,challan_no,pdf_path),proofs:payment_proofs(*)";

export function normalizeOrder(raw: Record<string, unknown>): TeamOrder {
  const row = raw as unknown as TeamOrder & { lines: OrderLine[] | OrderLine; unit: TeamOrder["unit"] | TeamOrder["unit"][]; shipment: TeamOrder["shipment"] | TeamOrder["shipment"][]; invoices: TeamOrder["invoices"] | TeamOrder["invoices"][]; proofs: PaymentProof[] | PaymentProof };
  const lines = asRows<OrderLine>(raw["lines"]).sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
  return { ...row, lines, unit: one(row.unit), shipment: one(row.shipment), invoices: asRows<TeamOrder["invoices"][number]>(raw["invoices"]), proofs: asRows<PaymentProof>(raw["proofs"]) };
}

export async function fetchOrder(orderId: string): Promise<TeamOrder> {
  const { data, error } = await table("orders").select(ORDER_SELECT).eq("id", orderId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("This order is not available to your account in its current stage. Return to your work queue.");
  return normalizeOrder(data as Record<string, unknown>);
}

export const AREA_STATUSES: Partial<Record<WorkArea, string[]>> = {
  SALES: ["quote_requested", "quote_sent", "quote_rejected", "quote_expired", "quote_accepted", "payment_submitted", "approved", "allotted", "ready_to_dispatch", "dispatched", "delivered", "closed", "cancelled"],
  FINANCE: ["payment_submitted", "payment_rejected", "approved", "allotted", "ready_to_dispatch", "dispatched", "delivered", "closed"],
  ALLOCATION: ["approved", "allotted", "ready_to_dispatch"],
  DISPATCH: ["allotted", "ready_to_dispatch", "dispatched", "delivered"],
  DELIVERY: ["dispatched", "delivered", "closed"],
};

export async function fetchAreaOrders(area: WorkArea, unitIds: string[], allPlants: boolean, limit = 200): Promise<TeamOrder[]> {
  const plantParts = area === "DISPATCH" || area === "DELIVERY";
  if (plantParts && !allPlants && unitIds.length === 0) return [];
  const rows: TeamOrder[] = [];
  for (let offset = 0; ; offset += limit) {
    let query = table("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).order("id").range(offset, offset + limit - 1);
    query = plantParts ? query.not("parent_order_id", "is", null) : query.is("parent_order_id", null);
    const statuses = AREA_STATUSES[area];
    if (statuses) query = query.in("status", statuses);
    if (plantParts && !allPlants) query = query.in("unit_id", unitIds);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const batch = asRows<Record<string, unknown>>(data);
    rows.push(...batch.map(normalizeOrder));
    if (batch.length < limit) return rows;
  }
}

export async function fetchSalesOrders(limit = 200): Promise<TeamOrder[]> {
  const rows: TeamOrder[] = [];
  for (let offset = 0; ; offset += limit) {
    const { data, error } = await table("orders").select(ORDER_SELECT).is("parent_order_id", null).order("created_at", { ascending: false }).order("id").range(offset, offset + limit - 1);
    if (error) throw new Error(error.message);
    const batch = asRows<Record<string, unknown>>(data);
    rows.push(...batch.map(normalizeOrder));
    if (batch.length < limit) return rows;
  }
}

export async function fetchPaymentProofs(status = "pending"): Promise<PaymentProof[]> {
  let query = table("payment_proofs").select("*,customer:customers(id,business_name,contact_name,mobile),order:orders(id,order_no,business_name,customer_name,grand_total,payment_method)").order("created_at", { ascending: false }).limit(200);
  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as PaymentProof[];
}

export async function fetchPaymentProof(id: string): Promise<PaymentProof> {
  const { data, error } = await table("payment_proofs").select("*,customer:customers(id,business_name,contact_name,mobile),order:orders(id,order_no,business_name,customer_name,grand_total,payment_method)").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("This payment proof is not available to your account.");
  return data as PaymentProof;
}

export type SalesDashboard = { totals: Record<string, unknown>; members: Record<string, unknown>[]; raw: Record<string, unknown> };

export async function fetchSalesDashboard(from: string, to: string): Promise<SalesDashboard> {
  const data = asObject(await rpc("sales_dashboard", { p_from: from, p_to: to }));
  const totals = asObject(data["totals"] ?? data["summary"] ?? data["current"] ?? data);
  return { totals, members: asRows<Record<string, unknown>>(data["members"] ?? data["team"]), raw: data };
}

export async function fetchStores(query = "", memberId?: string): Promise<StoreRow[]> {
  if (memberId) return asRows<StoreRow>(await rpc("sales_member_stores", { p_user_id: memberId, p_q: query || null }));
  return rpc<StoreRow[]>("sales_my_customers", query.trim() ? { p_q: query.trim() } : {});
}

export async function fetchStore(storeId: string): Promise<StoreRow> {
  const { data, error } = await table("customers").select("*").eq("id", storeId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("This customer is not available to your account.");
  return { ...data, business_name: data.business_name || data.contact_name } as StoreRow;
}

export async function fetchStoreDetails(storeId: string, from: string, to: string) {
  const [store, credit, bills, statement, orders] = await Promise.all([
    fetchStore(storeId),
    rpc("credit_status", { p_customer_id: storeId }),
    rpc("customer_open_bills", { p_customer_id: storeId }),
    rpc("customer_statement", { p_customer_id: storeId, p_from: from, p_to: to }),
    table("orders").select(ORDER_SELECT).eq("customer_id", storeId).is("parent_order_id", null).order("created_at", { ascending: false }).limit(12),
  ]);
  if (orders.error) throw new Error(orders.error.message);
  return { store, credit: asRows(credit)[0] ?? asObject(credit), bills: asRows<Record<string, unknown>>(bills), statement: asRows<Record<string, unknown>>(statement), orders: asRows<Record<string, unknown>>(orders.data).map(normalizeOrder) };
}

export type StockUnit = { id: string; name: string; code: string; products: { id: string; name: string; onHand: number; reserved: number; free: number; reorder: number }[] };

export async function fetchStock(unitIds: string[], allPlants: boolean): Promise<StockUnit[]> {
  if (!allPlants && unitIds.length === 0) return [];
  let unitQuery = table("units").select("id,name,display_name,code").eq("is_active", true).order("name");
  if (!allPlants) unitQuery = unitQuery.in("id", unitIds);
  const [unitResult, productResult] = await Promise.all([unitQuery, table("products").select("id,name,reorder_level").eq("is_active", true).order("name")]);
  if (unitResult.error) throw unitResult.error;
  if (productResult.error) throw productResult.error;
  const today = istToday();
  return Promise.all(((unitResult.data ?? []) as { id: string; name: string; display_name: string | null; code: string }[]).map(async (unit) => {
    const book = await rpc<Record<string, unknown>[]>("stock_book", { p_unit_id: unit.id, p_from: today, p_to: today });
    return { id: unit.id, name: unit.display_name || unit.name, code: unit.code, products: ((productResult.data ?? []) as { id: string; name: string; reorder_level: number | null }[]).map((product) => {
      const row = book.find((entry) => entry["product_id"] === product.id);
      return { id: product.id, name: product.name, onHand: Number(row?.["closing"] ?? 0), reserved: Number(row?.["reserved"] ?? 0), free: Number(row?.["available"] ?? 0), reorder: Number(row?.["reorder_level"] ?? product.reorder_level ?? 0) };
    }) };
  }));
}

export type SearchResult = { id: string; kind: "order" | "store"; title: string; subtitle: string };

export async function globalSearch(raw: string, includeStores: boolean): Promise<SearchResult[]> {
  const q = raw.trim();
  if (q.length < 2) return [];
  const like = `%${q.replaceAll(",", " ")}%`;
  const [ordersResult, invoicesResult, stores] = await Promise.all([
    table("orders").select("id,order_no,business_name,customer_name,customer_mobile").is("parent_order_id", null).or(`order_no.ilike.${like},business_name.ilike.${like},customer_name.ilike.${like},customer_mobile.ilike.${like}`).limit(8),
    table("invoices").select("order_id,invoice_no").ilike("invoice_no", like).not("order_id", "is", null).limit(8),
    includeStores ? fetchStores(q).catch(() => []) : Promise.resolve([]),
  ]);
  if (ordersResult.error) throw ordersResult.error;
  if (invoicesResult.error) throw invoicesResult.error;
  const orderRows = (ordersResult.data ?? []) as { id: string; order_no: string; business_name: string | null; customer_name: string | null; customer_mobile: string | null }[];
  const invoiceRows = (invoicesResult.data ?? []) as { order_id: string; invoice_no: string }[];
  const seen = new Set<string>();
  const results: SearchResult[] = [];
  for (const row of orderRows) { seen.add(row.id); results.push({ id: row.id, kind: "order", title: row.business_name || row.customer_name || row.order_no, subtitle: row.order_no }); }
  for (const row of invoiceRows) if (!seen.has(row.order_id)) { seen.add(row.order_id); results.push({ id: row.order_id, kind: "order", title: row.invoice_no, subtitle: "Bill" }); }
  for (const store of stores.slice(0, 6)) results.push({ id: store.id, kind: "store", title: store.business_name, subtitle: [store.customer_code, store.mobile, store.city].filter(Boolean).join(" · ") });
  return results.slice(0, 12);
}

export type TeamNotice = { id: number | string; event_key?: string; title?: string; body?: string | null; order_id?: string | null; ref_id?: string | null; created_at: string; read_at: string | null; values?: Record<string, unknown> };

export async function fetchNotices(): Promise<TeamNotice[]> {
  try {
    const data = await rpc("my_notifications", { p_limit: 80 });
    return asRows<TeamNotice>(data);
  } catch (first) {
    try {
      const fallback = await rpc("cc_notification_feed");
      return asRows<TeamNotice>(fallback);
    } catch {
      throw first;
    }
  }
}

export async function fetchFirms(): Promise<{ id: string; short_name: string | null; legal_name: string }[]> {
  const { data, error } = await table("firms").select("id,short_name,legal_name").eq("is_active", true).order("legal_name");
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; short_name: string | null; legal_name: string }[];
}
