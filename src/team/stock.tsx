import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { useTeamCopy } from "@/team/copy";
import { fetchStock, type StockUnit } from "@/team/data";
import { quantity } from "@/team/format";
import { asRows, errorMessage, one, rpc, table } from "@/team/rpc";
import { TeamButton, TeamChips, TeamEmpty, TeamError, TeamField, TeamInput, TeamSelect, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";
import { useWorkspace } from "@/team/workspace";

type Selected = { unit: StockUnit; product: StockUnit["products"][number] };

export function StockPage() {
  const { copy } = useTeamCopy();
  const { unitIds, allPlants, canWork } = useWorkspace();
  const [rows, setRows] = useState<StockUnit[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [unitId, setUnitId] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selected | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setRows(await fetchStock(unitIds, allPlants)); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [unitIds, allPlants]);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "stock_movements" }, { table: "orders" }], "team-stock", undefined, 30_000);
  const visible = useMemo(() => (rows ?? []).filter((unit) => unitId === "all" || unit.id === unitId).map((unit) => ({ ...unit, products: unit.products.filter((product) => product.name.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || product.free <= product.reorder)) })).filter((unit) => unit.products.length), [rows, unitId, query, filter]);
  return <TeamShell title={copy("stock")} active="work" onRefresh={load}><div className="grid gap-3"><TeamInput placeholder={copy("search")} value={query} onChange={(e) => setQuery(e.target.value)} /><TeamSelect aria-label={copy("plant")} value={unitId} onChange={(e) => setUnitId(e.target.value)}><option value="all">{copy("allPlantsFilter")}</option>{(rows ?? []).map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</TeamSelect><TeamChips value={filter} onChange={setFilter} items={[{ value: "all", label: copy("all") }, { value: "low", label: copy("lowStock") }]} /></div>{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{rows === null && !error ? <div className="mt-4"><TeamSkeleton /></div> : <div className="mt-4 grid gap-4">{visible.map((unit) => <section key={unit.id}><h2 className="mb-2 font-display text-base font-bold">{unit.name}</h2><div className="grid gap-2">{unit.products.map((product) => <button key={product.id} type="button" onClick={() => setSelected({ unit, product })} className="team-card grid grid-cols-[minmax(0,1fr)_repeat(3,auto)] items-center gap-3 p-3 text-left"><span className="min-w-0"><strong className="block truncate">{product.name}</strong>{product.free <= product.reorder && <span className="text-xs font-semibold text-destructive">{copy("lowStock")}</span>}</span>{[["inHand", product.onHand], ["reserved", product.reserved], ["free", product.free]].map(([label, value]) => <span key={String(label)} className="text-center"><small className="block text-[10px] text-muted-foreground">{copy(String(label))}</small><strong className={Number(value) < 0 ? "text-destructive" : ""}>{quantity(value)}</strong></span>)}</button>)}</div></section>)}</div>}{rows !== null && visible.length === 0 && <TeamEmpty title={copy("noResults")} />}{selected && <StockEditor selected={selected} onClose={() => setSelected(null)} onSaved={async () => { setSelected(null); await load(); }} />}</TeamShell>;
}

function StockEditor({ selected, onClose, onSaved }: { selected: Selected; onClose: () => void; onSaved: () => Promise<void> }) {
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const { canWork } = useWorkspace();
  const [view, setView] = useState(canWork("STOCK") ? "step" : "history");
  const [mode, setMode] = useState<"add" | "reduce">("add");
  const [reason, setReason] = useState("Production");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = Number(qty);
  const after = selected.product.onHand + (Number.isFinite(n) && n > 0 ? mode === "add" ? n : -n : 0);
  const reasons = mode === "add" ? ["Production", "Opening stock", "Count correction"] : ["Damage", "Count correction"];
  const valid = n > 0 && ((mode === "add" && reason !== "Count correction") || note.trim());
  const save = async () => { if (!canWork("STOCK") || !requireOnline() || !valid) return; setBusy(true); setError(null); try { const type = reason === "Production" ? "production" : reason === "Opening stock" ? "opening" : reason === "Damage" ? "damage" : "adjustment"; const signedQty = mode === "reduce" && type === "adjustment" ? -n : n; await rpc("record_stock", { p_unit_id: selected.unit.id, p_product_id: selected.product.id, p_qty: signedQty, p_type: type, p_note: type === "adjustment" && mode === "reduce" ? `${reason}: ${note.trim()}` : note.trim() || null }); toast.success(copy("saved")); await onSaved(); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <div className="fixed inset-0 z-50 grid place-items-end bg-navy-deep/40 p-0 sm:place-items-center sm:p-4"><section className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-background p-5 shadow-soft sm:rounded-3xl"><div className="flex items-center justify-between"><div><h2 className="font-display text-lg font-bold">{selected.product.name}</h2><p className="text-sm text-muted-foreground">{selected.unit.name}</p></div><TeamButton variant="ghost" onClick={onClose}>{copy("close")}</TeamButton></div><div className="mt-3 grid grid-cols-3 gap-2 text-center">{[["inHand", selected.product.onHand], ["reserved", selected.product.reserved], ["free", selected.product.free]].map(([key, value]) => <div key={String(key)} className="rounded-xl bg-muted p-3"><small>{copy(String(key))}</small><strong className="block text-lg">{quantity(value)}</strong></div>)}</div><TeamChips value={view} onChange={setView} items={[...(canWork("STOCK") ? [{ value: "step", label: copy("thisStep") }] : []), { value: "history", label: copy("history") }]} />{view === "history" ? <StockHistory unitId={selected.unit.id} productId={selected.product.id} /> : canWork("STOCK") && <><TeamChips value={mode} onChange={(value) => { const next = value as "add" | "reduce"; setMode(next); setReason(next === "add" ? "Production" : "Damage"); }} items={[{ value: "add", label: copy("add") }, { value: "reduce", label: copy("reduce") }]} /><div className="mt-3 grid gap-3"><TeamField label={copy("quantity")}><TeamInput autoFocus type="number" min={1} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} /></TeamField>{qty && <p className="text-sm font-semibold text-primary">{copy("afterStock", { n: after })}</p>}<TeamField label={copy("reason")}><TeamSelect value={reason} onChange={(e) => setReason(e.target.value)}>{reasons.map((value) => <option key={value} value={value}>{copy(value === "Production" ? "production" : value === "Opening stock" ? "openingStock" : value === "Count correction" ? "countCorrection" : "damage")}</option>)}</TeamSelect></TeamField><TeamField label={copy("note")} optional={mode === "add" && reason !== "Count correction"}><TeamTextarea value={note} onChange={(e) => setNote(e.target.value)} /></TeamField><TeamButton disabled={!valid || busy || !online} onClick={() => void save()}>{busy ? copy("loading") : copy(mode === "add" ? "addStock" : "reduceStock")}</TeamButton>{error && <TeamError message={error} />}</div></>}</section></div>;
}

function StockHistory({ unitId, productId }: { unitId: string; productId: string }) {
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void table("stock_movements").select("id,qty,movement_type,note,created_at").eq("unit_id", unitId).eq("product_id", productId).order("created_at", { ascending: false }).limit(200).then(({ data, error: cause }) => { if (cause) setError(cause.message); else setRows(asRows(data)); });
  }, [unitId, productId]);
  return <div className="mt-4">{error && <TeamError message={error} />}{rows === null && !error ? <TeamSkeleton /> : rows?.length === 0 ? <TeamEmpty title="No stock movements" /> : <div className="divide-y divide-border">{rows?.map((row) => <article key={String(row["id"])} className="py-3 text-sm"><strong>{quantity(row["qty"])} · {String(row["movement_type"] ?? "").replaceAll("_", " ")}</strong><p className="mt-1 text-muted-foreground">{String(row["note"] ?? "")}</p><time className="text-xs text-muted-foreground">{new Date(String(row["created_at"])).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</time></article>)}</div>}</div>;
}
