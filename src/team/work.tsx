import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "@tanstack/react-router";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { OrderCard } from "@/team/cards";
import { useTeamCopy } from "@/team/copy";
import { fetchAreaOrders, type TeamOrder } from "@/team/data";
import { errorMessage, rpc } from "@/team/rpc";
import { TeamButton, TeamChips, TeamEmpty, TeamError, TeamField, TeamInput, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";
import { useWorkspace } from "@/team/workspace";
import { FinanceWork } from "@/team/finance";
import { BulkDispatch } from "@/team/bulk-dispatch";
import { canBulkDispatch } from "@/team/bulk-dispatch-policy";

function queueGroups(area: string, copy: (key: string) => string) {
  if (area === "SALES") return [{ key: "pending", label: copy("work"), statuses: ["quote_requested", "quote_rejected", "quote_expired"] }, { key: "quoted", label: copy("sendRate"), statuses: ["quote_sent"] }, { key: "approved", label: copy("approve"), statuses: ["quote_accepted", "payment_submitted", "approved", "allotted", "ready_to_dispatch", "dispatched", "delivered", "closed"] }, { key: "cancelled", label: copy("cancelOrder"), statuses: ["cancelled"] }];
  if (area === "ALLOCATION") return [{ key: "pending", label: copy("toAllot"), statuses: ["approved"] }, { key: "allotted", label: copy("allotted"), statuses: ["allotted", "ready_to_dispatch"] }];
  if (area === "DISPATCH") return [{ key: "pending", label: copy("toLoad"), statuses: ["allotted", "ready_to_dispatch"] }, { key: "sent", label: copy("sent"), statuses: ["dispatched"] }, { key: "delivered", label: copy("delivered"), statuses: ["delivered"] }];
  if (area === "DELIVERY") return [{ key: "pending", label: copy("work"), statuses: ["dispatched"] }, { key: "delivered", label: copy("delivered"), statuses: ["delivered", "closed"] }];
  return [{ key: "all", label: copy("all"), statuses: [] }];
}

export function OrderQueue({ area }: { area: "SALES" | "ALLOCATION" | "DISPATCH" | "DELIVERY" }) {
  const { copy } = useTeamCopy();
  const { unitIds, allPlants, canWork, tabs, permissions } = useWorkspace();
  const [rows, setRows] = useState<TeamOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [group, setGroup] = useState("pending");
  const [selected, setSelected] = useState<string[]>([]);
  const load = useCallback(async () => { try { setRows(await fetchAreaOrders(area, unitIds, allPlants)); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [area, unitIds, allPlants]);
  useEffect(() => { setGroup("pending"); setSelected([]); void load(); }, [load, area]);
  useLiveRefresh(load, [{ table: "orders" }, { table: "invoices" }, { table: "payment_proofs" }], `team-work-${area}`, undefined, 30_000);
  const groups = useMemo(() => queueGroups(area, copy), [area, copy]);
  const active = groups.find((item) => item.key === group) ?? groups[0];
  const filtered = (rows ?? []).filter((order) => active?.key === "all" || active?.statuses.includes(order.status));
  return <TeamShell title={copy("work")} active="work" onRefresh={load}><TeamChips value={active?.key ?? "pending"} onChange={setGroup} items={groups.map((item) => ({ value: item.key, label: `${item.label} · ${(rows ?? []).filter((order) => item.key === "all" || item.statuses.includes(order.status)).length}` }))} />{area === "DISPATCH" && canBulkDispatch(tabs, permissions) && active?.key === "pending" && <BulkDispatch orders={filtered.filter((order) => selected.includes(order.id))} onSaved={async () => { setSelected([]); await load(); }} />}{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{rows === null && !error ? <div className="mt-4"><TeamSkeleton rows={5} /></div> : <div className="mt-4 grid gap-3 md:grid-cols-2">{filtered.map((order) => <div key={order.id} className="relative">{area === "DISPATCH" && canBulkDispatch(tabs, permissions) && active?.key === "pending" && <label className="absolute right-3 top-12 z-10 grid h-10 w-10 place-items-center rounded-xl bg-card shadow-sm"><input type="checkbox" className="h-5 w-5" aria-label={`${copy("bulkDispatch")} ${order.order_no}`} checked={selected.includes(order.id)} onChange={(e) => setSelected((old) => e.target.checked ? [...old, order.id] : old.filter((id) => id !== order.id))} /></label>}<OrderCard order={order} /></div>)}</div>}{rows !== null && filtered.length === 0 && <TeamEmpty title={copy("emptyQueue")} body={copy("emptyQueueBody")} />}</TeamShell>;
}

export function WorkPage() {
  const { activeArea } = useWorkspace();
  if (activeArea === "DRIVER") return <Navigate to="/driver" replace />;
  if (activeArea === "LOADER") return <Navigate to="/loader" replace />;
  if (activeArea === "SECURITY") return <Navigate to="/security" replace />;
  if (activeArea === "STOCK") return <Navigate to="/stock" replace />;
  if (activeArea === "DIRECTOR") return <Navigate to="/" replace />;
  if (activeArea === "SALESMAN" || activeArea === "ASM") return <Navigate to="/orders" replace />;
  if (activeArea === "FINANCE") return <FinanceWork />;
  if (activeArea && ["SALES", "ALLOCATION", "DISPATCH", "DELIVERY"].includes(activeArea)) return <OrderQueue area={activeArea as "SALES" | "ALLOCATION" | "DISPATCH" | "DELIVERY"} />;
  return null;
}
