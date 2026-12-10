import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { MapPin, MessageCircle, Phone, Plus, Store } from "lucide-react";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { istToday } from "@/lib/ist";
import { OrderCard, StoreCard, MetricCard } from "@/team/cards";
import { useTeamCopy } from "@/team/copy";
import { fetchSalesDashboard, fetchStoreDetails, fetchStores, type SalesDashboard, type StoreRow } from "@/team/data";
import { dateIN, money, monthRange, threeMonthsAgo } from "@/team/format";
import { errorMessage, numeric } from "@/team/rpc";
import { useWorkspace } from "@/team/workspace";
import { visible } from "@/team/policy";
import { CustomerActions } from "@/team/customer-work";
import { TeamButton, TeamEmpty, TeamError, TeamField, TeamInput, TeamShell, TeamSkeleton } from "@/team/shell";

export function StoresPage({ memberId }: { memberId?: string }) {
  const { copy } = useTeamCopy();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<StoreRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setRows(await fetchStores(query, memberId)); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [query, memberId]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 250); return () => window.clearTimeout(timer); }, [load]);
  return <TeamShell title={copy("stores")} active="stores" onRefresh={load}><TeamField label={copy("searchButton")}><TeamInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={copy("search")} /></TeamField>{!memberId && <Link to="/new-order" className="my-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground"><Plus className="h-5 w-5" />{copy("newOrder")}</Link>}{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{rows === null && !error ? <div className="mt-4"><TeamSkeleton /></div> : <div className="mt-4 grid gap-3 md:grid-cols-2">{rows?.map((store) => <StoreCard key={store.id} store={store} {...(memberId ? { memberId } : {})} />)}</div>}{rows?.length === 0 && <TeamEmpty title={copy("noResults")} body={copy("noResultsBody")} />}</TeamShell>;
}

export function StoreDetailPage({ storeId, memberId }: { storeId: string; memberId?: string }) {
  const { tabs } = useWorkspace();
  const { copy } = useTeamCopy();
  const navigate = useNavigate();
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchStoreDetails>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = istToday();
  const load = useCallback(async () => { try { setData(await fetchStoreDetails(storeId, threeMonthsAgo(today), today)); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [storeId, today]);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "orders" }, { table: "invoices" }, { table: "payment_proofs" }], `team-store-${storeId}`, undefined, 30_000);
  const store = data?.store;
  const credit = data?.credit ?? {};
  const customerActions = <CustomerActions customerId={storeId} />;
  const address = store ? [store.address_line1, store.address_line2, store.landmark, store.city, store.state, store.pincode].filter(Boolean).join(", ") : "";
  const mapUrl = store?.latitude && store?.longitude ? `https://www.google.com/maps/search/?api=1&query=${store.latitude},${store.longitude}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || store?.business_name || "")}`;
  return <TeamShell title={store?.business_name || copy("storeDetail")} back active="stores" onRefresh={load} footer={store && <div className="grid grid-cols-3 gap-2"><TeamButton variant="outline" onClick={() => { if (store.mobile) window.location.href = `tel:${store.mobile}`; }}><Phone className="mr-1 inline h-4 w-4" />{copy("call")}</TeamButton><TeamButton variant="outline" onClick={() => { if (store.mobile) window.open(`https://wa.me/91${store.mobile.replace(/\D/g, "").slice(-10)}`, "_blank", "noopener"); }}><MessageCircle className="mr-1 inline h-4 w-4" />{copy("whatsapp")}</TeamButton><TeamButton onClick={() => void navigate({ to: "/new-order", search: { store: store.id } })}>{copy("newOrder")}</TeamButton></div>}>{error && <TeamError message={error} onRetry={() => void load()} />}{!data && !error ? <TeamSkeleton rows={5} /> : data && store && <><section className="team-card p-4"><div className="flex items-start gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary/10 text-secondary"><Store className="h-6 w-6" /></span><div className="min-w-0"><h2 className="break-words font-display text-lg font-bold">{store.business_name}</h2><p className="text-sm text-muted-foreground">{[store.contact_name, store.mobile].filter(Boolean).join(" · ")}</p></div></div>{address && <a href={mapUrl} target="_blank" rel="noreferrer" className="mt-4 flex items-start gap-2 text-sm font-semibold text-primary"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span className="flex-1">{address}<small className="mt-1 block text-secondary">{copy("map")}</small></span></a>}</section>{customerActions}{visible(tabs,"finance")&&<Link to="/statements/$customerId" params={{customerId:storeId}} className="my-4 block min-h-12 font-semibold text-primary">Full customer statement</Link>}<div className="mt-4 grid grid-cols-2 gap-3"><MetricCard label={copy("outstanding")} value={money(credit["out_outstanding"])} danger={numeric(credit["out_outstanding"]) > 0} /><MetricCard label={copy("overdue")} value={money(credit["out_overdue"])} danger={numeric(credit["out_overdue"]) > 0} /></div><section className="mt-5"><h2 className="mb-3 font-display text-lg font-bold">{copy("openBills")}</h2>{data.bills.length ? <div className="team-card divide-y divide-border">{data.bills.map((bill) => <div key={String(bill["ref_id"])} className="flex items-center justify-between gap-3 p-3 text-sm"><div><strong>{String(bill["ref_no"] ?? "—")}</strong><p className="text-xs text-muted-foreground">{copy("dueDate")}: {dateIN(String(bill["due_date"] ?? ""))}</p></div><strong className="text-destructive">{money(bill["balance"])}</strong></div>)}</div> : <TeamEmpty title={copy("openBills")} />}</section><section className="mt-5"><h2 className="mb-3 font-display text-lg font-bold">{copy("recentOrders")}</h2><div className="grid gap-3">{data.orders.map((order) => <OrderCard key={order.id} order={order} />)}</div></section><section className="mt-5"><h2 className="mb-3 font-display text-lg font-bold">{copy("ledger")}</h2>{data.statement.length ? <div className="team-card overflow-x-auto"><table className="w-full min-w-[34rem] text-sm"><thead className="bg-muted text-left"><tr><th className="p-3">{copy("date")}</th><th className="p-3">{copy("bill")}</th><th className="p-3 text-right">{copy("debit")}</th><th className="p-3 text-right">{copy("credit")}</th><th className="p-3 text-right">{copy("balance")}</th></tr></thead><tbody>{data.statement.map((row, index) => <tr key={index} className="border-t border-border"><td className="p-3 whitespace-nowrap">{dateIN(String(row["entry_date"] ?? ""))}</td><td className="p-3">{String(row["ref_no"] ?? row["description"] ?? "—")}</td><td className="p-3 text-right">{money(row["debit"])}</td><td className="p-3 text-right">{money(row["credit"])}</td><td className="p-3 text-right font-semibold">{money(row["balance"])}</td></tr>)}</tbody></table></div> : <TeamEmpty title={copy("ledger")} />}</section></>}</TeamShell>;
}

export function TeamMemberPage({ memberId }: { memberId: string }) {
  const { copy } = useTeamCopy();
  const [dashboard, setDashboard] = useState<SalesDashboard | null>(null);
  const [stores, setStores] = useState<StoreRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const range = monthRange("thisMonth");
  const load = useCallback(async () => { try { const [d, s] = await Promise.all([fetchSalesDashboard(range.from, range.to), fetchStores("", memberId)]); setDashboard(d); setStores(s); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [memberId, range.from, range.to]);
  useEffect(() => { void load(); }, [load]);
  const member = dashboard?.members.find((row) => String(row["user_id"] ?? row["id"] ?? row["uid"]) === memberId);
  return <TeamShell title={String(member?.["name"] ?? member?.["full_name"] ?? copy("team"))} back active="stores" onRefresh={load}>{error && <TeamError message={error} onRetry={() => void load()} />}{!dashboard && !error ? <TeamSkeleton /> : <><div className="grid grid-cols-2 gap-3"><MetricCard label={copy("storesMetric")} value={numeric(member?.["stores"] ?? member?.["store_count"])} /><MetricCard label={copy("ordersMetric")} value={numeric(member?.["orders"] ?? member?.["order_count"])} /><MetricCard label={copy("salesMetric")} value={money(member?.["sales"] ?? member?.["sales_total"] ?? member?.["billed"])} /><MetricCard label={copy("collectedMetric")} value={money(member?.["collected"] ?? member?.["collected_total"])} /><MetricCard label={copy("outstandingMetric")} value={money(member?.["outstanding"] ?? member?.["outstanding_total"])} /></div><h2 className="mb-3 mt-5 font-display text-lg font-bold">{copy("stores")}</h2><div className="grid gap-3">{stores?.map((store) => <StoreCard key={store.id} store={store} {...(memberId ? { memberId } : {})} />)}</div>{stores?.length === 0 && <TeamEmpty title={copy("noResults")} />}</>}</TeamShell>;
}
