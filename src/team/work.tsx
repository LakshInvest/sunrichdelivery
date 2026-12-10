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
import { shipmentValid } from "@/team/workflow-policy";

function queueGroups(area: string, copy: (key: string) => string) {
  if (area === "SALES") return [{ key: "pending", label: copy("work"), statuses: ["quote_requested", "quote_rejected", "quote_expired"] }, { key: "quoted", label: copy("sendRate"), statuses: ["quote_sent"] }, { key: "approved", label: copy("approve"), statuses: ["quote_accepted", "payment_submitted", "approved", "allotted", "ready_to_dispatch", "dispatched", "delivered", "closed"] }, { key: "cancelled", label: copy("cancelOrder"), statuses: ["cancelled"] }];
  if (area === "ALLOCATION") return [{ key: "pending", label: copy("toAllot"), statuses: ["approved"] }, { key: "allotted", label: copy("allotted"), statuses: ["allotted", "ready_to_dispatch"] }];
  if (area === "DISPATCH") return [{ key: "pending", label: copy("toLoad"), statuses: ["allotted", "ready_to_dispatch"] }, { key: "sent", label: copy("sent"), statuses: ["dispatched"] }, { key: "delivered", label: copy("delivered"), statuses: ["delivered"] }];
  if (area === "DELIVERY") return [{ key: "pending", label: copy("work"), statuses: ["dispatched"] }, { key: "delivered", label: copy("delivered"), statuses: ["delivered", "closed"] }];
  return [{ key: "all", label: copy("all"), statuses: [] }];
}

export function OrderQueue({ area }: { area: "SALES" | "ALLOCATION" | "DISPATCH" | "DELIVERY" }) {
  const { copy } = useTeamCopy();
  const { unitIds, allPlants, canWork } = useWorkspace();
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
  return <TeamShell title={copy("work")} active="work" onRefresh={load}><TeamChips value={active?.key ?? "pending"} onChange={setGroup} items={groups.map((item) => ({ value: item.key, label: `${item.label} · ${(rows ?? []).filter((order) => item.key === "all" || item.statuses.includes(order.status)).length}` }))} />{area === "DISPATCH" && canWork("DISPATCH") && active?.key === "pending" && filtered.length > 0 && <BulkDispatch orders={filtered.filter((order) => selected.includes(order.id))} onSaved={async () => { setSelected([]); await load(); }} />}{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{rows === null && !error ? <div className="mt-4"><TeamSkeleton rows={5} /></div> : <div className="mt-4 grid gap-3 md:grid-cols-2">{filtered.map((order) => <div key={order.id} className="relative">{area === "DISPATCH" && canWork("DISPATCH") && active?.key === "pending" && <label className="absolute right-3 top-12 z-10 grid h-10 w-10 place-items-center rounded-xl bg-card shadow-sm"><input type="checkbox" className="h-5 w-5" aria-label={`${copy("bulkDispatch")} ${order.order_no}`} checked={selected.includes(order.id)} onChange={(e) => setSelected((old) => e.target.checked ? [...old, order.id] : old.filter((id) => id !== order.id))} /></label>}<OrderCard order={order} /></div>)}</div>}{rows !== null && filtered.length === 0 && <TeamEmpty title={copy("emptyQueue")} body={copy("emptyQueueBody")} />}</TeamShell>;
}

function BulkDispatch({ orders, onSaved }: { orders: TeamOrder[]; onSaved: () => Promise<void> }) {
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const { canWork } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vehicle_no: "", driver_name: "", driver_mobile: "", transporter_name: "", transporter_id: null, lr_no: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!orders.length) return null;
  const valid = shipmentValid(orders.every((order) => order.delivery_mode === "pickup"), form);
  const save = async () => { if (!canWork("DISPATCH") || !requireOnline() || !valid) return; setBusy(true); setError(null); try { await rpc("cc_set_shipment", { p_order_ids: orders.map((order) => order.id), p: form }); for (const order of orders) await rpc("cc_mark_ready_to_deliver", { p_order_id: order.id }); await onSaved(); setOpen(false); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <section className="team-card mt-3 p-3">{!open ? <TeamButton className="w-full" onClick={() => setOpen(true)}>{copy("bulkDispatch")} · {orders.length}</TeamButton> : <div className="grid gap-2"><TeamField label={copy("vehicleNo")}><TeamInput value={form.vehicle_no} onChange={(e) => setForm({ ...form, vehicle_no: e.target.value.toUpperCase().replace(/\s/g, "") })} /></TeamField><TeamField label={copy("driverName")}><TeamInput value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} /></TeamField><TeamField label={copy("driverMobile")}><TeamInput inputMode="numeric" value={form.driver_mobile} onChange={(e) => setForm({ ...form, driver_mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></TeamField><TeamField label={copy("transporter")}><TeamInput value={form.transporter_name} onChange={(e) => setForm({ ...form, transporter_name: e.target.value })} /></TeamField><TeamField label={copy("lrNo")}><TeamInput value={form.lr_no} onChange={(e) => setForm({ ...form, lr_no: e.target.value })} /></TeamField><TeamButton disabled={!valid || busy || !online} onClick={() => void save()}>{busy ? copy("loading") : copy("bulkDispatch")}</TeamButton></div>}{error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}</section>;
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
