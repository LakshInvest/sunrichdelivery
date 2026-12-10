import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { OrderCard } from "@/team/cards";
import { useTeamCopy } from "@/team/copy";
import { fetchAreaOrders, fetchSalesOrders, type TeamOrder } from "@/team/data";
import { errorMessage } from "@/team/rpc";
import { TeamChips, TeamEmpty, TeamError, TeamInput, TeamShell, TeamSkeleton } from "@/team/shell";
import { useWorkspace } from "@/team/workspace";

export function OrdersPage({ allOrders = false }: { allOrders?: boolean } = {}) {
  const { copy } = useTeamCopy();
  const { activeArea, unitIds, allPlants } = useWorkspace();
  const [rows, setRows] = useState<TeamOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const load = useCallback(async () => {
    if (!activeArea) return;
    try { setRows(allOrders || activeArea === "SALESMAN" || activeArea === "ASM" ? await fetchSalesOrders() : await fetchAreaOrders(activeArea, unitIds, allPlants)); setError(null); } catch (cause) { setError(errorMessage(cause)); }
  }, [activeArea, unitIds, allPlants, allOrders]);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "orders" }, { table: "invoices" }, { table: "payment_proofs" }], `team-orders-${activeArea ?? "none"}`, undefined, 30_000);
  const filtered = useMemo(() => (rows ?? []).filter((order) => {
    const done = ["delivered", "closed", "cancelled", "quote_rejected"].includes(order.status);
    const matchesFilter = filter === "all" || (filter === "done" ? done : !done);
    const haystack = `${order.order_no} ${order.business_name ?? ""} ${order.customer_name ?? ""} ${order.customer_mobile ?? ""}`.toLowerCase();
    return matchesFilter && haystack.includes(query.trim().toLowerCase());
  }), [rows, filter, query]);
  return <TeamShell title={allOrders ? "All orders" : copy("orders")} active="orders" onRefresh={load}><div className="grid gap-3"><TeamInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={copy("search")} aria-label={copy("searchButton")} /><TeamChips value={filter} onChange={setFilter} items={[{ value: "all", label: copy("all") }, { value: "active", label: copy("work") }, { value: "done", label: copy("delivered") }]} /></div>{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{rows === null && !error ? <div className="mt-4"><TeamSkeleton rows={5} /></div> : <div className="mt-4 grid gap-3 md:grid-cols-2">{filtered.map((order) => <OrderCard key={order.id} order={order} />)}</div>}{rows !== null && filtered.length === 0 && <TeamEmpty title={copy("noResults")} body={copy("noResultsBody")} />}</TeamShell>;
}
