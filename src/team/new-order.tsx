import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { Check, Minus, Package, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { browserStorageUrl } from "@/lib/supabase-url";
import { addDays, boxLabel, localized, money, packLine } from "@/team/format";
import { istToday } from "@/lib/ist";
import { useTeamCopy } from "@/team/copy";
import { fetchStores, type StoreRow } from "@/team/data";
import { asRows, errorMessage, rpc, table } from "@/team/rpc";
import { TeamButton, TeamChips, TeamEmpty, TeamError, TeamField, TeamInput, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";
import { useWorkspace } from "@/team/workspace";
import { catalogueFilters, categoryKey, type ProductCategory } from "@/team/catalogue";
import type { Lang } from "@/lib/l10n";

export type CatalogueProduct = { id: string; name: string; name_hi: string | null; name_mr: string | null; pack_label: string | null; pack_label_hi: string | null; pack_label_mr: string | null; category_id: string | null; category_code: string | null; image_url: string | null; price: number | null; pickup_price: number | null; delivered_price: number | null; default_delivery_mode: string | null; units_per_sell_unit: number | null; volume_ml: number | null; min_order_qty: number; max_order_qty: number | null; sort_order: number; can_order: boolean };
type Address = { id: string; label: string; address_line1: string; city: string | null; is_default: boolean };
type Result = { order_id: string; order_no: string; status: string };
type Draft = {
  store: StoreRow | null;
  products: CatalogueProduct[];
  cart: Record<string, number>;
  addresses: Address[];
  deliveryMode: "sunrich" | "pickup";
  deliveryDate: string;
  addressId: string;
  note: string;
  result: Result | null;
  pick: (store: StoreRow) => Promise<void>;
  setQty: (id: string, qty: number) => void;
  setProducts: (products: CatalogueProduct[]) => void;
  setDeliveryMode: (mode: "sunrich" | "pickup") => void;
  setDeliveryDate: (date: string) => void;
  setAddressId: (id: string) => void;
  setNote: (note: string) => void;
  send: () => Promise<void>;
  sameStore: () => Promise<void>;
  clear: () => void;
  busy: boolean;
  error: string | null;
};
const DraftContext = createContext<Draft | null>(null);
export function useOrderDraft() { const value = useContext(DraftContext); if (!value) throw new Error("Order draft missing"); return value; }

export function NewOrderProvider() {
  const { sales } = useWorkspace();
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [store, setStore] = useState<StoreRow | null>(sales.picked as StoreRow | null);
  const [products, setProducts] = useState<CatalogueProduct[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<"sunrich" | "pickup">("sunrich");
  const [deliveryDate, setDeliveryDate] = useState(addDays(istToday(), 1));
  const [addressId, setAddressId] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pick = useCallback(async (next: StoreRow) => { setBusy(true); setError(null); try { await rpc("sales_pick_customer", { p_customer_id: next.id }); setStore(next); setProducts([]); setCart({}); setResult(null); const [addressResult, customerResult] = await Promise.all([table("customer_addresses").select("id,label,address_line1,city,is_default").eq("customer_id", next.id).eq("is_active", true).order("is_default", { ascending: false }), table("customers").select("default_delivery_mode").eq("id", next.id).single()]); if (addressResult.error) throw addressResult.error; const rows = (addressResult.data ?? []) as Address[]; setAddresses(rows); setAddressId((rows.find((row) => row.is_default) ?? rows[0])?.id ?? ""); setDeliveryMode(customerResult.data?.default_delivery_mode === "pickup" ? "pickup" : "sunrich"); } catch (cause) { setError(errorMessage(cause)); throw cause; } finally { setBusy(false); } }, []);
  const setQty = (id: string, qty: number) => setCart((old) => { const next = { ...old }; if (qty <= 0) delete next[id]; else next[id] = Math.floor(qty); return next; });
  const send = async () => { if (!requireOnline() || !store) return; const lines = Object.entries(cart).filter(([, qty]) => qty > 0).map(([product_id, qty]) => ({ product_id, qty })); if (!lines.length) return; setBusy(true); setError(null); try { const delivery: Record<string, unknown> = { delivery_mode: deliveryMode, delivery_date: deliveryDate }; if (deliveryMode === "sunrich" && addressId) delivery["address_id"] = addressId; const answer = await rpc<Result>("request_quote", { p_lines: lines, p_delivery: delivery, p_note: note.trim() || null }); await rpc("sales_pick_customer", { p_customer_id: null }); setResult(answer); setCart({}); toast.success(copy("orderSent", { no: answer.order_no })); } catch (cause) { setError(errorMessage(cause)); throw cause; } finally { setBusy(false); } };
  const sameStore = async () => { if (!store) return; await pick(store); };
  const clear = () => { setStore(null); setProducts([]); setCart({}); setResult(null); setNote(""); };
  const value = useMemo<Draft>(() => ({ store, products, cart, addresses, deliveryMode, deliveryDate, addressId, note, result, pick, setQty, setProducts, setDeliveryMode, setDeliveryDate, setAddressId, setNote, send, sameStore, clear, busy, error }), [store, products, cart, addresses, deliveryMode, deliveryDate, addressId, note, result, pick, send, sameStore, busy, error]);
  return <DraftContext.Provider value={value}>{!online && <div className="sr-only">{copy("offline")}</div>}<Outlet /></DraftContext.Provider>;
}

export function PickStoreStep({ initialStore }: { initialStore?: string }) {
  const { copy } = useTeamCopy();
  const draft = useOrderDraft();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<StoreRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { const timer = window.setTimeout(() => { void fetchStores(query).then(setRows).catch((cause) => setError(errorMessage(cause))); }, 200); return () => window.clearTimeout(timer); }, [query]);
  useEffect(() => { if (initialStore && rows) { const found = rows.find((row) => row.id === initialStore); if (found && draft.store?.id !== found.id) void draft.pick(found).then(() => navigate({ to: "/new-order/catalogue" })).catch(() => undefined); } }, [initialStore, rows, draft, navigate]);
  return <TeamShell title={copy("chooseStore")} back active="stores"><TeamInput autoFocus placeholder={copy("search")} value={query} onChange={(e) => setQuery(e.target.value)} />{(error || draft.error) && <div className="mt-3"><TeamError message={error || draft.error || ""} /></div>}{rows === null ? <div className="mt-4"><TeamSkeleton /></div> : <div className="mt-4 grid gap-3">{rows.map((store) => <button key={store.id} type="button" disabled={draft.busy} className="team-card min-h-16 p-4 text-left" onClick={() => void draft.pick(store).then(() => navigate({ to: "/new-order/catalogue" })).catch(() => undefined)}><strong>{store.business_name}</strong><span className="mt-1 block text-sm text-muted-foreground">{[store.contact_name, store.city, store.mobile].filter(Boolean).join(" · ")}</span></button>)}</div>}{rows?.length === 0 && <TeamEmpty title={copy("noResults")} />}</TeamShell>;
}

export function CatalogueStep() {
  const { copy, lang } = useTeamCopy();
  const draft = useOrderDraft();
  const navigate = useNavigate();
  const [category, setCategory] = useState("all");
  const [categoryRows, setCategoryRows] = useState<ProductCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!draft.store) { void navigate({ to: "/new-order", replace: true }); return; }
    let alive = true;
    setLoading(true); setCategory("all");
    void Promise.all([rpc("my_catalogue"), table("product_categories").select("id,code,name,name_hi,name_mr").eq("is_active", true).order("sort_order").limit(500)]).then(([data, categories]) => {
      if (!alive) return;
      if (categories.error) throw categories.error;
      draft.setProducts(asRows<CatalogueProduct>(data)); setCategoryRows((categories.data ?? []) as ProductCategory[]); setError(null);
    }).catch((cause) => { if (alive) setError(errorMessage(cause)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [draft.store?.id]);
  const categories = useMemo(() => catalogueFilters(draft.products, categoryRows, lang, copy("other")), [draft.products, categoryRows, lang, copy]);
  const visible = draft.products.filter((product) => category === "all" || categoryKey(product) === category);
  const count = Object.values(draft.cart).reduce((sum, qty) => sum + qty, 0);
  return <TeamShell title={draft.store?.business_name || copy("catalogue")} back active="stores" footer={<TeamButton className="w-full" disabled={!count} onClick={() => void navigate({ to: "/new-order/review" })}>{copy("reviewOrder")} · {boxLabel(count, lang)}</TeamButton>}>{(error || draft.error) && <TeamError message={error || draft.error || ""} />}{categories.length > 1 && <div className="mb-4"><TeamChips value={category} onChange={setCategory} items={[{ value: "all", label: copy("all") }, ...categories]} /></div>}{loading ? <TeamSkeleton rows={5} /> : <div className="grid gap-3 sm:grid-cols-2">{visible.map((product) => <ProductCard key={product.id} product={product} qty={draft.cart[product.id] ?? 0} setQty={(qty) => draft.setQty(product.id, qty)} lang={lang} />)}</div>}{!loading && visible.length === 0 && <TeamEmpty title={copy("noResults")} />}</TeamShell>;
}

function ProductCard({ product, qty, setQty, lang }: { product: CatalogueProduct; qty: number; setQty: (qty: number) => void; lang: Lang }) {
  const { copy } = useTeamCopy();
  const name = localized(product.name, product.name_hi, product.name_mr, lang);
  const pack = localized(product.pack_label, product.pack_label_hi, product.pack_label_mr, lang);
  const price = product.default_delivery_mode === "pickup" ? product.pickup_price ?? product.price : product.delivered_price ?? product.price;
  const max = product.max_order_qty ?? 99999;
  return <article className="team-card p-3"><div className="flex gap-3">{product.image_url ? <img src={browserStorageUrl(product.image_url)} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-card object-contain" /> : <span className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-secondary/10 text-secondary"><Package className="h-8 w-8" /></span>}<div className="min-w-0 flex-1"><h2 className="break-words font-display text-sm font-bold">{name}</h2><p className="mt-1 text-xs text-muted-foreground">{packLine(pack, product.units_per_sell_unit, product.volume_ml)}</p><p className={`mt-2 text-sm font-bold ${price == null ? "text-muted-foreground" : "text-primary"}`}>{price == null ? copy("rateOnRequest") : money(price)}</p></div></div><div className="mt-3 flex items-center justify-between gap-2"><div className="flex items-center gap-1 rounded-full bg-muted p-1"><button type="button" aria-label="minus" className="grid h-10 w-10 place-items-center rounded-full bg-card" disabled={qty <= 0} onClick={() => setQty(qty - 1 <= 0 ? 0 : qty - 1)}><Minus className="h-4 w-4" /></button><input aria-label={`${copy("quantity")} ${name}`} inputMode="numeric" className="w-14 bg-transparent text-center font-bold outline-none" value={qty} onChange={(e) => { const value = Math.floor(Number(e.target.value.replace(/\D/g, "")) || 0); setQty(value === 0 ? 0 : Math.min(max, Math.max(product.min_order_qty, value))); }} /><button type="button" aria-label="plus" className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground" disabled={!product.can_order || qty >= max} onClick={() => setQty(qty === 0 ? Math.max(1, product.min_order_qty) : Math.min(max, qty + 1))}><Plus className="h-4 w-4" /></button></div>{qty > 0 && <button type="button" aria-label={copy("back")} className="grid h-11 w-11 place-items-center text-destructive" onClick={() => setQty(0)}><Trash2 className="h-5 w-5" /></button>}</div></article>;
}

export function ReviewStep() {
  const { copy, lang } = useTeamCopy();
  const draft = useOrderDraft();
  const navigate = useNavigate();
  const [dateChoice, setDateChoice] = useState("tomorrow");
  const rows = Object.entries(draft.cart).map(([id, qty]) => ({ product: draft.products.find((item) => item.id === id), qty })).filter((row): row is { product: CatalogueProduct; qty: number } => !!row.product && row.qty > 0);
  const subtotal = rows.reduce((sum, row) => { const price = draft.deliveryMode === "pickup" ? row.product.pickup_price ?? row.product.price : row.product.delivered_price ?? row.product.price; return sum + (price ?? 0) * row.qty; }, 0);
  const unpriced = rows.some((row) => (draft.deliveryMode === "pickup" ? row.product.pickup_price ?? row.product.price : row.product.delivered_price ?? row.product.price) == null);
  const submit = async () => { try { await draft.send(); await navigate({ to: "/new-order/success" }); } catch { /* Server message remains visible. */ } };
  return <TeamShell title={copy("reviewOrder")} back active="stores" footer={<TeamButton className="w-full" disabled={!rows.length || draft.busy} onClick={() => void submit()}>{draft.busy ? copy("loading") : copy(unpriced ? "askRate" : "sendOrder")}</TeamButton>}><section className="team-card p-4"><h2 className="font-display text-base font-bold">{draft.store?.business_name}</h2><div className="mt-2 divide-y divide-border">{rows.map(({ product, qty }) => <div key={product.id} className="flex justify-between gap-3 py-3 text-sm"><span>{localized(product.name, product.name_hi, product.name_mr, lang)}<small className="block text-muted-foreground">{boxLabel(qty, lang)}</small></span><strong>{(() => { const price = draft.deliveryMode === "pickup" ? product.pickup_price ?? product.price : product.delivered_price ?? product.price; return price == null ? copy("ratePending") : money(price * qty); })()}</strong></div>)}</div><p className="mt-3 flex justify-between border-t border-border pt-3"><span>{copy("subtotal")}</span><strong>{money(subtotal)}</strong></p>{unpriced && <p className="mt-1 text-right text-xs text-muted-foreground">{copy("rateOnRequest")}</p>}</section><div className="mt-4 grid gap-4"><TeamChips value={draft.deliveryMode} onChange={(value) => draft.setDeliveryMode(value as "sunrich" | "pickup")} items={[{ value: "sunrich", label: copy("delivery") }, { value: "pickup", label: copy("pickup") }]} /><TeamField label={copy("deliveryDate")}><TeamChips value={dateChoice} onChange={(value) => { setDateChoice(value); if (value === "today") draft.setDeliveryDate(istToday()); if (value === "tomorrow") draft.setDeliveryDate(addDays(istToday(), 1)); }} items={[{ value: "today", label: copy("today") }, { value: "tomorrow", label: copy("tomorrow") }, { value: "custom", label: copy("chooseDate") }]} /></TeamField>{dateChoice === "custom" && <TeamInput type="date" min={istToday()} max={addDays(istToday(), 30)} value={draft.deliveryDate} onChange={(e) => draft.setDeliveryDate(e.target.value)} />}{draft.deliveryMode === "sunrich" && draft.addresses.length > 0 && <TeamField label={copy("address")}><select className="min-h-12 rounded-xl border border-input bg-card px-3" value={draft.addressId} onChange={(e) => draft.setAddressId(e.target.value)}>{draft.addresses.map((address) => <option key={address.id} value={address.id}>{address.label} · {address.address_line1}{address.city ? `, ${address.city}` : ""}</option>)}</select></TeamField>}<TeamField label={copy("note")} optional><TeamTextarea value={draft.note} onChange={(e) => draft.setNote(e.target.value)} /></TeamField>{draft.error && <TeamError message={draft.error} />}</div></TeamShell>;
}

export function OrderSuccessStep() {
  const { copy } = useTeamCopy();
  const draft = useOrderDraft();
  const navigate = useNavigate();
  if (!draft.result) return <TeamShell title={copy("newOrder")}><TeamEmpty title={copy("noResults")} /><Link to="/new-order" className="block text-center font-bold text-primary">{copy("newOrder")}</Link></TeamShell>;
  return <TeamShell title={copy("newOrder")} active="stores"><div className="flex flex-col items-center py-10 text-center"><span className="grid h-20 w-20 place-items-center rounded-full bg-success/15"><Check className="h-10 w-10 text-success" /></span><h2 className="mt-5 font-display text-2xl font-bold text-primary">{copy("orderSent", { no: draft.result.order_no })}</h2><p className="mt-2 text-sm text-muted-foreground">{copy("orderSentBody")}</p><TeamButton className="mt-8 w-full" onClick={() => void draft.sameStore().then(() => navigate({ to: "/new-order/catalogue" }))}>{copy("sameStore")}</TeamButton><TeamButton className="mt-2 w-full" variant="outline" onClick={() => { draft.clear(); void navigate({ to: "/stores" }); }}>{copy("backStores")}</TeamButton><Link to="/orders/$orderId" params={{ orderId: draft.result.order_id }} className="mt-4 min-h-11 font-semibold text-primary">{copy("orderDetail")}</Link></div></TeamShell>;
}
