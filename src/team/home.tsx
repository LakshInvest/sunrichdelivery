import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Plus } from "lucide-react";
import { useTeamAuth } from "@/lib/team-auth";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { istToday } from "@/lib/ist";
import { MetricCard, OrderCard, PersonCard } from "@/team/cards";
import { useTeamCopy } from "@/team/copy";
import { fetchAreaOrders, fetchFirms, fetchSalesDashboard, fetchStores, type SalesDashboard, type TeamOrder } from "@/team/data";
import { dateIN, money, monthRange, quantity } from "@/team/format";
import { workPath } from "@/team/policy";
import { asObject, asRows, errorMessage, numeric, rpc, table } from "@/team/rpc";
import { TeamButton, TeamChips, TeamEmpty, TeamError, TeamField, TeamInput, TeamSelect, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";
import { useWorkspace } from "@/team/workspace";

function metric(data: Record<string, unknown>, names: string[]): number {
  return numeric(...names.map((name) => data[name]));
}

function PeriodPicker({ range, setRange }: { range: { from: string; to: string }; setRange: (range: { from: string; to: string }) => void }) {
  const { copy } = useTeamCopy();
  const [preset, setPreset] = useState("thisMonth");
  return <div className="grid gap-2"><TeamChips value={preset} onChange={(value) => { setPreset(value); if (value !== "custom") setRange(monthRange(value as "thisMonth" | "lastMonth")); }} items={[{ value: "thisMonth", label: copy("thisMonth") }, { value: "lastMonth", label: copy("lastMonth") }, { value: "custom", label: copy("custom") }]} />{preset === "custom" && <div className="grid grid-cols-2 gap-2"><TeamField label={copy("from")}><TeamInput type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></TeamField><TeamField label={copy("to")}><TeamInput type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></TeamField></div>}</div>;
}

function SalesHome({ asm }: { asm: boolean }) {
  const { staff } = useTeamAuth();
  const { copy } = useTeamCopy();
  const { refresh: refreshWorkspace } = useWorkspace();
  const [range, setRange] = useState(monthRange("thisMonth"));
  const [data, setData] = useState<SalesDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setData(await fetchSalesDashboard(range.from, range.to)); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [range.from, range.to]);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "orders" }, { table: "invoices" }, { table: "payment_proofs" }], `team-sales-${asm ? "asm" : "mine"}`, undefined, 30_000);
  const members = useMemo(() => [...(data?.members ?? [])].sort((a, b) => Number((b["user_id"] ?? b["id"]) === staff?.id) - Number((a["user_id"] ?? a["id"]) === staff?.id)), [data, staff?.id]);
  return <TeamShell title={copy(asm ? "teamSales" : "mySales")} onRefresh={async () => { await Promise.all([load(), refreshWorkspace()]); }} search><PeriodPicker range={range} setRange={setRange} /><Link to="/new-order" className="mb-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary font-display text-base font-bold text-primary-foreground shadow-soft"><Plus className="h-5 w-5" />{copy("newOrder")}</Link>{error && <TeamError message={error} onRetry={() => void load()} />}{!data && !error ? <TeamSkeleton rows={4} /> : data && <><div className="grid grid-cols-2 gap-3 md:grid-cols-3"><MetricCard label={copy("storesMetric")} value={quantity(metric(data.totals, ["stores", "store_count", "total_stores"]))} /><MetricCard label={copy("ordersMetric")} value={quantity(metric(data.totals, ["orders", "order_count", "total_orders"]))} /><MetricCard label={copy("salesMetric")} value={money(metric(data.totals, ["sales", "sales_total", "billed", "total_sales"]))} /><MetricCard label={copy("collectedMetric")} value={money(metric(data.totals, ["collected", "collection", "collected_total"]))} /><MetricCard label={copy("outstandingMetric")} value={money(metric(data.totals, ["outstanding", "outstanding_total", "due"]))} danger={metric(data.totals, ["outstanding", "outstanding_total", "due"]) > 0} /><MetricCard label={copy("sleepingStores")} value={quantity(metric(data.totals, ["no_order_30d", "sleeping_stores", "inactive_stores", "stores_no_order_30d"]))} /></div>{asm && <section className="mt-6"><h2 className="mb-3 font-display text-lg font-bold">{copy("team")}</h2><div className="grid gap-3">{members.length ? members.map((member) => { const id = String(member["user_id"] ?? member["id"] ?? member["uid"] ?? ""); const name = String(member["name"] ?? member["full_name"] ?? "—"); const summary = `${quantity(metric(member, ["stores", "store_count"]))} ${copy("storesMetric")} · ${quantity(metric(member, ["orders", "order_count"]))} ${copy("ordersMetric")} · ${money(metric(member, ["sales", "sales_total", "billed"]))}`; return id ? <Link key={id} to="/team/$memberId" params={{ memberId: id }}><PersonCard name={`${name}${id === staff?.id ? ` · ${copy("you")}` : ""}`} subtitle={summary} first={id === staff?.id} /></Link> : <PersonCard key={name} name={name} subtitle={summary} />; }) : <TeamEmpty title={copy("team")} body={copy("emptyQueueBody")} />}</div></section>}</>}</TeamShell>;
}

type DirectorData = Record<string, unknown>;

function DirectorHome() {
  const { copy } = useTeamCopy();
  const [range, setRange] = useState(monthRange("thisMonth"));
  const [firm, setFirm] = useState("all");
  const [firms, setFirms] = useState<{ id: string; short_name: string | null; legal_name: string }[]>([]);
  const [data, setData] = useState<DirectorData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { const [dashboard, firmRows] = await Promise.all([rpc<DirectorData>("cc_director_dashboard", { p_from: range.from, p_to: range.to, p_firm_id: firm === "all" ? null : firm, p_unit_id: null }), firms.length ? Promise.resolve(firms) : fetchFirms()]); setData(dashboard); setFirms(firmRows); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [range.from, range.to, firm, firms]);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "orders" }, { table: "invoices" }, { table: "payment_proofs" }], "team-director", undefined, 30_000);
  const current = asObject(data?.["current"]);
  const outstanding = asObject(data?.["outstanding"]);
  const trend = asRows<Record<string, unknown>>(data?.["trend"]);
  const maxTrend = Math.max(1, ...trend.flatMap((row) => [numeric(row["billed"]), numeric(row["collected"])]));
  const lists = [{ key: "top_customers", title: copy("topCustomers"), name: "customer", value: "billed" }, { key: "top_products", title: copy("topProducts"), name: "product", value: "packs" }];
  return <TeamShell title={copy("businessSummary")} onRefresh={load} search><div className="grid gap-3"><PeriodPicker range={range} setRange={setRange} /><TeamField label={copy("firm")}><TeamSelect value={firm} onChange={(e) => setFirm(e.target.value)}><option value="all">{copy("allFirms")}</option>{firms.map((row) => <option key={row.id} value={row.id}>{row.short_name || row.legal_name}</option>)}</TeamSelect></TeamField></div>{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{!data && !error ? <div className="mt-4"><TeamSkeleton rows={4} /></div> : data && <><div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4"><MetricCard label={copy("salesMetric")} value={money(current["billed"])} /><MetricCard label={copy("collectedMetric")} value={money(current["collected"])} /><MetricCard label={copy("outstandingMetric")} value={money(outstanding["total"])} danger={numeric(outstanding["due_90_plus"]) > 0} /><MetricCard label={copy("packs")} value={quantity(current["packs"])} /></div>{numeric(outstanding["due_90_plus"]) > 0 && <p className="mt-3 text-sm font-semibold text-destructive">{copy("due90")}: {money(outstanding["due_90_plus"])}</p>}{trend.length > 0 && <section className="team-card mt-4 p-4"><h2 className="font-display text-base font-bold">{copy("salesVsCollection")}</h2><div className="mt-5 flex h-36 items-end gap-1" aria-label={copy("salesVsCollection")}>{trend.map((row, index) => <div key={index} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${dateIN(String(row["date"]))}: ${money(row["billed"])} / ${money(row["collected"])}`}><div className="flex h-28 w-full items-end justify-center gap-0.5"><span className="w-1/3 rounded-t bg-primary" style={{ height: `${Math.max(2, numeric(row["billed"]) / maxTrend * 100)}%` }} /><span className="w-1/3 rounded-t bg-secondary" style={{ height: `${Math.max(2, numeric(row["collected"]) / maxTrend * 100)}%` }} /></div><span className="text-[9px] text-muted-foreground">{String(row["date"] ?? "").slice(8, 10)}</span></div>)}</div></section>}<div className="mt-4 grid gap-4 md:grid-cols-2">{lists.map((list) => <section key={list.key} className="team-card p-4"><h2 className="font-display text-base font-bold">{list.title}</h2><ul className="mt-3 grid gap-3">{asRows<Record<string, unknown>>(data?.[list.key]).slice(0, 5).map((row, index) => <li key={index} className="flex justify-between gap-3 text-sm"><span className="min-w-0 truncate">{String(row[list.name] ?? row["customer_name"] ?? "—")}</span><strong className="shrink-0">{list.value === "billed" ? money(row[list.value]) : quantity(row[list.value])}</strong></li>)}</ul></section>)}</div><DirectorList title={copy("topDebtors")} rows={asRows(outstanding["top_debtors"])} nameKey="customer_name" valueKey="total_due" moneyValue /><DirectorList title={copy("plantWise")} rows={asRows(data?.["plants"])} nameKey="plant" valueKey="billed" moneyValue bars /><Approvals /></>}</TeamShell>;
}

function DirectorList({ title, rows, nameKey, valueKey, moneyValue, bars }: { title: string; rows: Record<string, unknown>[]; nameKey: string; valueKey: string; moneyValue?: boolean; bars?: boolean }) {
  const max = Math.max(1, ...rows.map((row) => numeric(row[valueKey])));
  if (!rows.length) return null;
  return <section className="team-card mt-4 p-4"><h2 className="font-display text-base font-bold">{title}</h2><ul className="mt-3 grid gap-3">{rows.slice(0, 5).map((row, index) => <li key={index}><div className="flex justify-between gap-3 text-sm"><span className="min-w-0 truncate">{String(row[nameKey] ?? row["customer"] ?? "—")}</span><strong>{moneyValue ? money(row[valueKey]) : quantity(row[valueKey])}</strong></div>{bars && <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-secondary" style={{ width: `${numeric(row[valueKey]) / max * 100}%` }} /></div>}</li>)}</ul></section>;
}

export function Approvals() {
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => { const { data, error: e } = await table("customers").select("id,business_name,contact_name,mobile,city,submitted_at").eq("status", "pending_approval").order("submitted_at", { ascending: true }).limit(30); if (e) setError(e.message); else { setRows((data ?? []) as Record<string, unknown>[]); setError(null); } }, []);
  useEffect(() => { void load(); }, [load]);
  const act = async (id: string, approve: boolean) => { if (!requireOnline()) return; if (!approve && !reason[id]?.trim()) { setError(copy("reasonRequired")); return; } setBusy(id); try { await rpc(approve ? "approve_customer" : "reject_customer", approve ? { p_customer_id: id } : { p_customer_id: id, p_reason: reason[id]?.trim() }); await load(); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(""); } };
  return <section className="mt-6"><h2 className="mb-3 font-display text-lg font-bold">{copy("approvals")}</h2>{error && <TeamError message={error} onRetry={() => void load()} />}{rows === null && !error ? <TeamSkeleton rows={2} /> : rows?.length === 0 ? <TeamEmpty title={copy("noApprovals")} /> : <div className="grid gap-3">{rows?.map((row) => { const id = String(row["id"]); return <article key={id} className="team-card p-4"><p className="font-bold">{String(row["business_name"] ?? row["contact_name"] ?? "—")}</p><p className="mt-1 text-sm text-muted-foreground">{[row["mobile"], row["city"]].filter(Boolean).join(" · ")}</p><TeamTextarea className="mt-3 min-h-16" placeholder={copy("reason")} value={reason[id] ?? ""} onChange={(e) => setReason((old) => ({ ...old, [id]: e.target.value }))} /><div className="mt-3 grid grid-cols-2 gap-2"><TeamButton variant="outline" disabled={!online || busy === id} onClick={() => void act(id, false)}>{copy("reject")}</TeamButton><TeamButton disabled={!online || busy === id} onClick={() => void act(id, true)}>{copy("approve")}</TeamButton></div></article>; })}</div>}</section>;
}

function QueueHome({ area }: { area: "SALES" | "FINANCE" | "ALLOCATION" | "DISPATCH" | "DELIVERY" }) {
  const { copy } = useTeamCopy();
  const { unitIds, allPlants } = useWorkspace();
  const [rows, setRows] = useState<TeamOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setRows(await fetchAreaOrders(area, unitIds, allPlants)); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [area, unitIds, allPlants]);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "orders" }, { table: "invoices" }, { table: "payment_proofs" }], `team-home-${area}`, undefined, 30_000);
  const open = rows?.filter((order) => !["delivered", "closed", "cancelled"].includes(order.status)) ?? [];
  const value = rows?.reduce((sum, order) => sum + order.grand_total, 0) ?? 0;
  return <TeamShell title={copy("work")} onRefresh={load} search><div className="mb-4 grid grid-cols-3 gap-3"><MetricCard label={copy("ordersMetric")} value={rows?.length ?? "…"} /><MetricCard label={copy("emptyQueue")} value={open.length} /><MetricCard label={copy("total")} value={money(value)} /></div>{error && <TeamError message={error} onRetry={() => void load()} />}{rows === null && !error ? <TeamSkeleton /> : <div className="grid gap-3">{rows?.slice(0, 5).map((order) => <OrderCard key={order.id} order={order} />)}</div>}{rows?.length === 0 && <TeamEmpty title={copy("emptyQueue")} body={copy("emptyQueueBody")} />}<Link to="/work" className="mt-4 flex min-h-12 items-center justify-center rounded-xl border border-border bg-card text-sm font-bold text-primary">{copy("viewAll")}</Link></TeamShell>;
}

function LegacyHome({ area }: { area: "DRIVER" | "LOADER" | "SECURITY" | "STOCK" }) {
  const { copy } = useTeamCopy();
  return <TeamShell title={copy("home")} search={area === "STOCK"}><section className="team-card p-5"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-success/10"><CheckCircle2 className="h-7 w-7 text-success" /></span><h2 className="mt-4 font-display text-xl font-bold">{copy(`area.${area}`) === `area.${area}` ? area : copy(`area.${area}`)}</h2><p className="mt-2 text-sm text-muted-foreground">{copy("emptyQueueBody")}</p><Link to={workPath(area) as never} className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">{copy("work")}</Link></section></TeamShell>;
}

export function TeamHome() {
  const { ready, activeArea } = useWorkspace();
  const { copy } = useTeamCopy();
  if (!ready) return <TeamShell title={copy("home")}><TeamSkeleton rows={4} /></TeamShell>;
  if (activeArea === "SALESMAN") return <SalesHome asm={false} />;
  if (activeArea === "ASM") return <SalesHome asm />;
  if (activeArea === "DIRECTOR") return <DirectorHome />;
  if (activeArea && ["SALES", "FINANCE", "ALLOCATION", "DISPATCH", "DELIVERY"].includes(activeArea)) return <QueueHome area={activeArea as "SALES" | "FINANCE" | "ALLOCATION" | "DISPATCH" | "DELIVERY"} />;
  if (activeArea && ["DRIVER", "LOADER", "SECURITY", "STOCK"].includes(activeArea)) return <LegacyHome area={activeArea as "DRIVER" | "LOADER" | "SECURITY" | "STOCK"} />;
  return <TeamShell title={copy("home")}><TeamEmpty title={copy("noWork")} /></TeamShell>;
}
