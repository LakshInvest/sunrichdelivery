import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { photoUrl } from "@/lib/photo";
import { useTeamCopy } from "@/team/copy";
import { fetchOrder, fetchPaymentProof, type PaymentProof, type TeamOrder } from "@/team/data";
import { FinanceDecision } from "@/team/finance-decision";
import { independentProofAction, proofRights } from "@/team/proof-policy";
import { useWorkspace } from "@/team/workspace";
import { dateIN, money } from "@/team/format";
import { asRows, errorMessage, rpc } from "@/team/rpc";
import { TeamButton, TeamError, TeamField, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";

function ZoomPhoto({ path, onClose }: { path: string; onClose: () => void }) {
  const { copy } = useTeamCopy();
  const [url, setUrl] = useState("");
  const [scale, setScale] = useState(1);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const distance = useRef(0);
  useEffect(() => { void photoUrl(path).then((value) => setUrl(value ?? "")); }, [path]);
  const down = (event: PointerEvent<HTMLImageElement>) => { event.currentTarget.setPointerCapture(event.pointerId); pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); if (pointers.current.size === 2) { const [a, b] = [...pointers.current.values()]; distance.current = a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; } };
  const move = (event: PointerEvent<HTMLImageElement>) => { if (!pointers.current.has(event.pointerId)) return; pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); if (pointers.current.size === 2) { const [a, b] = [...pointers.current.values()]; if (a && b && distance.current) setScale((old) => Math.min(5, Math.max(1, old * Math.hypot(a.x - b.x, a.y - b.y) / distance.current))); distance.current = Math.hypot(a && b ? a.x - b.x : 0, a && b ? a.y - b.y : 0); } };
  const up = (event: PointerEvent<HTMLImageElement>) => { pointers.current.delete(event.pointerId); distance.current = 0; };
  return <div className="fixed inset-0 z-[100] flex flex-col bg-navy-deep/95 p-4 text-primary-foreground"><div className="flex items-center justify-between"><strong>{copy("proofPhoto")}</strong><div className="flex gap-2"><button className="team-icon-button" aria-label="Zoom out" onClick={() => setScale((old) => Math.max(1, old - 0.25))}><Minus /></button><button className="team-icon-button" aria-label="Zoom in" onClick={() => setScale((old) => Math.min(5, old + 0.25))}><Plus /></button><button className="team-icon-button" aria-label={copy("close")} onClick={onClose}><X /></button></div></div><div className="mt-4 flex min-h-0 flex-1 items-center justify-center overflow-auto">{url && <img src={url} alt={copy("proofPhoto")} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="max-h-full max-w-full origin-center touch-none select-none object-contain transition-transform" style={{ transform: `scale(${scale})` }} />}</div></div>;
}

export function PaymentDetailPage({ proofId }: { proofId: string }) {
  const { tabs, permissions } = useWorkspace();
  const rights = proofRights(tabs, permissions);
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [proof, setProof] = useState<PaymentProof | null>(null);
  const [order, setOrder] = useState<TeamOrder | null>(null);
  const [bills, setBills] = useState<Record<string, unknown>[]>([]);
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { const row = await fetchPaymentProof(proofId); setProof(row); const [orderRow, billRows] = await Promise.all([row.order_id ? fetchOrder(row.order_id) : Promise.resolve(null), rpc("customer_open_bills", { p_customer_id: row.customer_id })]); setOrder(orderRow); setBills(asRows(billRows)); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, [proofId]);
  useEffect(() => { void load(); }, [load]);
  const decide = async (verify: boolean) => { if (!(verify ? rights.verify : rights.reject) || busy || !requireOnline() || !proof || !independentProofAction(proof.status, order?.status) || (!verify && !reason.trim()) || (verify && !window.confirm("Verify this payment proof?"))) return; setBusy(true); setError(null); try { if (verify) await rpc("verify_payment_proof", { p_id: proof.id }); else await rpc("review_payment_proof", { p_id: proof.id, p_verified: false, p_reason: reason.trim() }); toast.success(copy("saved")); await load(); setRejecting(false); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  const due = bills.reduce((sum, bill) => sum + Number(bill["balance"] ?? 0), 0);
  return <TeamShell title={proof?.order?.order_no || copy("paymentsVerify")} back active="work" onRefresh={load}>{error && <TeamError message={error} onRetry={() => void load()} />}{!proof && !error ? <TeamSkeleton rows={4} /> : proof && <><section className="team-card p-4"><h2 className="font-display text-lg font-bold">{proof.customer?.business_name || proof.customer?.contact_name || "—"}</h2><div className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><p className="text-muted-foreground">{copy("paid")}</p><strong className="text-xl text-primary">{money(proof.amount)}</strong></div><div><p className="text-muted-foreground">{copy("total")}</p><strong>{money(proof.order?.grand_total)}</strong></div><div><p className="text-muted-foreground">{copy("mode")}</p><strong>{proof.method}</strong></div><div><p className="text-muted-foreground">{copy("date")}</p><strong>{dateIN(proof.paid_on)}</strong></div><div className="col-span-2"><p className="text-muted-foreground">{copy("utr")}</p><strong>{proof.reference || "—"}</strong></div><div className="col-span-2"><p className="text-muted-foreground">{copy("outstanding")}</p><strong className="text-destructive">{money(due)}</strong></div></div>{proof.order && proof.amount < proof.order.grand_total && <p className="mt-3 font-semibold text-destructive">{copy("shortBy", { amount: money(proof.order.grand_total - proof.amount) })}</p>}</section>{proof.screenshot_path && <button type="button" className="team-card mt-4 min-h-14 w-full p-4 font-bold text-primary" onClick={() => setZoom(true)}>{copy("proofPhoto")} · {copy("viewAll")}</button>}{order && <section className="team-card mt-4 p-4"><h2 className="font-display text-base font-bold">{copy("items")}</h2><div className="mt-2 divide-y divide-border">{order.lines.map((line) => <div key={line.id} className="flex justify-between gap-3 py-2 text-sm"><span>{line.product_name} · {line.qty}</span><strong>{money(line.line_total)}</strong></div>)}</div></section>}{order?.status === "payment_submitted" && <div className="mt-4"><FinanceDecision order={order} onSaved={load} /></div>}{(rights.verify || rights.reject) && independentProofAction(proof.status, order?.status) && <section className="team-action-card mt-4"><div className="grid grid-cols-2 gap-2">{rights.reject && <TeamButton variant="danger" disabled={busy || !online} onClick={() => setRejecting(true)}>{copy("reject")}</TeamButton>}{rights.verify && <TeamButton disabled={busy || !online} onClick={() => void decide(true)}>{busy ? copy("loading") : copy("verify")}</TeamButton>}</div></section>}{rejecting && <section className="team-card mt-4 p-4"><TeamField label={copy("reason")}><TeamTextarea value={reason} onChange={(e) => setReason(e.target.value)} /></TeamField><TeamButton className="mt-3 w-full" variant="danger" disabled={!reason.trim() || busy || !online} onClick={() => void decide(false)}>{copy("reject")}</TeamButton></section>}</>}{zoom && proof?.screenshot_path && <ZoomPhoto path={proof.screenshot_path} onClose={() => setZoom(false)} />}</TeamShell>;
}
