import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ExternalLink, FileText, Printer, Share2, Split, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { openExternal, shareText } from "@/lib/native";
import { PhotoInput, usePhotoUploading } from "@/components/team/ui";
import { useTeamAuth } from "@/lib/team-auth";
import { useTeamCopy } from "@/team/copy";
import type { TeamOrder } from "@/team/data";
import { boxLabel, money, packLine } from "@/team/format";
import { canDecideFinance } from "@/team/policy";
import { useWorkspace } from "@/team/workspace";
import { allocationComplete, allocationParts, allocationStockSufficient, dispatchEditable, shipmentValid } from "@/team/workflow-policy";
import { asRows, errorMessage, numeric, rpc, table } from "@/team/rpc";
import { TeamButton, TeamChips, TeamError, TeamField, TeamInput, TeamSelect, TeamTextarea, useOnlineAction } from "@/team/shell";

import { shipmentTransporterEdit } from "@/team/proof-policy";
import { allocationDraftKey, validAllocationDraft } from "@/team/allocation-draft";

function ActionError({ error }: { error: string | null }) { return error ? <p role="alert" className="mt-3 break-words rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">{error}</p> : null; }

export function QuoteForm({ order, onSaved }: { order: TeamOrder; onSaved: () => Promise<void> }) {
  const { staff } = useTeamAuth();
  const { canWork } = useWorkspace();
  const { copy, lang } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [options, setOptions] = useState<Record<string, unknown>[]>([]);
  const [rates, setRates] = useState<Record<string, { rate: number; source: "last" | "plan" | "manual" }>>({});
  const [hours, setHours] = useState("48");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowed = canWork("SALES") && ["quote_requested", "quote_sent", "quote_rejected", "quote_expired", "quote_accepted", "payment_submitted", "payment_rejected", "cancelled"].includes(order.status);
  const load = useCallback(async () => { setLoading(true); try { const rows = asRows<Record<string, unknown>>(await rpc("cc_quote_rate_options", { p_order_id: order.id })); setOptions(rows); const next: typeof rates = {}; for (const row of rows) { const current = row["current_rate"]; const last = row["last_rate"]; const plan = row["plan_rate"]; next[String(row["line_id"])] = { rate: numeric(current ?? last ?? plan), source: current != null ? "manual" : last != null ? "last" : plan != null ? "plan" : "manual" }; } setRates(next); if (order.company_id) { const setting = await table("app_settings").select("quote_valid_hours").eq("company_id", order.company_id).single(); if (!setting.error) setHours(String(setting.data?.quote_valid_hours ?? 48)); } setError(null); } catch (cause) { setError(errorMessage(cause)); } finally { setLoading(false); } }, [order.id, order.company_id]);
  useEffect(() => { if (allowed) void load(); else setLoading(false); }, [allowed, load]);
  if (!allowed) return null;
  const subtotal = options.reduce((sum, row) => sum + numeric(row["qty"]) * (rates[String(row["line_id"])]?.rate ?? 0), 0);
  const discount = order.lines.reduce((sum, line) => sum + Number(line.discount_amount || 0), 0) + Number(order.scheme_discount || 0);
  const valid = options.length > 0 && options.every((row) => { const rate = rates[String(row["line_id"])]?.rate ?? 0; return rate > 0 && (row["mrp"] == null || rate <= numeric(row["mrp"])); }) && numeric(hours) >= 1 && numeric(hours) <= 720;
  const send = async () => { if (!requireOnline() || !valid) return; setBusy(true); setError(null); try { await rpc("cc_send_quote", { p_order_id: order.id, p_lines: options.map((row) => ({ line_id: String(row["line_id"]), rate: rates[String(row["line_id"])]?.rate ?? 0, source: rates[String(row["line_id"])]?.source ?? "manual" })), p_note: note.trim() || null, p_valid_hours: numeric(hours) }); toast.success(copy("saved")); await onSaved(); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <section className="team-action-card"><h2 className="font-display text-lg font-bold">{order.status === "quote_requested" ? copy("sendRate") : copy("sendNewRate")}</h2>{loading ? <p className="mt-3 text-sm text-muted-foreground">{copy("loading")}</p> : <div className="mt-3 grid gap-3">{options.map((row) => { const id = String(row["line_id"]); const value = rates[id]?.rate ?? 0; return <div key={id} className="rounded-2xl border border-border p-3"><div className="flex items-start justify-between gap-3"><div><strong>{String(row["name"] ?? "—")}</strong><p className="text-xs text-muted-foreground">{packLine(String(row["pack_label"] ?? ""), null, null)}</p></div><span className="text-sm">{boxLabel(numeric(row["qty"]), lang)}</span></div><div className="mt-3 grid grid-cols-[1fr_7rem] items-end gap-2"><TeamField label={copy("rate")}><TeamInput type="number" min="0.01" step="0.01" inputMode="decimal" aria-label={`${copy("rate")} ${String(row["name"])}`} value={value || ""} onChange={(e) => setRates((old) => ({ ...old, [id]: { rate: Number(e.target.value), source: "manual" } }))} /></TeamField><p className="pb-3 text-right text-sm font-bold">{money(numeric(row["qty"]) * value)}</p></div>{row["last_rate"] != null && <button type="button" className="mt-1 min-h-8 text-xs font-semibold text-secondary" onClick={() => setRates((old) => ({ ...old, [id]: { rate: numeric(row["last_rate"]), source: "last" } }))}>{copy("lastRate", { rate: money(row["last_rate"]) })}</button>}</div>; })}<TeamField label={copy("note")} optional><TeamTextarea value={note} onChange={(e) => setNote(e.target.value)} /></TeamField><TeamField label={copy("rateValid")}><TeamInput type="number" min={1} max={720} value={hours} onChange={(e) => setHours(e.target.value)} /></TeamField><div className="rounded-xl bg-muted p-3 text-sm"><p className="flex justify-between"><span>{copy("subtotal")}</span><strong>{money(subtotal)}</strong></p>{discount > 0 && <p className="mt-1 flex justify-between"><span>{copy("discount")}</span><strong>− {money(discount)}</strong></p>}<p className="mt-2 flex justify-between text-base"><span>{copy("total")}</span><strong>{money(subtotal - discount)}</strong></p></div><TeamButton disabled={!valid || busy || !online} onClick={() => void send()}>{busy ? copy("loading") : order.status === "quote_requested" ? copy("sendRate") : copy("sendNewRate")}</TeamButton></div>}<ActionError error={error} /></section>;
}

type SplitRow = { line_id: string; unit_id: string; qty: number };

export function AllocationForm({ order, onSaved }: { order: TeamOrder; onSaved: () => Promise<void> }) {
  const { staff } = useTeamAuth();
  const { canWork } = useWorkspace();
  const { copy, lang } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [stock, setStock] = useState<Record<string, unknown>[]>([]);
  const [splits, setSplits] = useState<SplitRow[]>(() => order.lines.map((line) => ({ line_id: line.id, unit_id: "", qty: line.qty })));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [partsLocked, setPartsLocked] = useState(true);
  const [draftReady, setDraftReady] = useState(false);
  const lineFingerprint = JSON.stringify(order.lines.map(line=>({id:line.id,qty:line.qty})));
  const draftKey = staff?.id ? allocationDraftKey(staff.id,order.id) : null;
  useEffect(()=>{setDraftReady(false);if(!draftKey)return;try{const raw=sessionStorage.getItem(draftKey);const parsed:unknown=raw?JSON.parse(raw):null;if(validAllocationDraft(parsed,order.lines)){setSplits(parsed.splits);setNote(parsed.note);}}catch{}setDraftReady(true);},[draftKey,lineFingerprint]);
  useEffect(()=>{if(!draftKey||!draftReady)return;try{sessionStorage.setItem(draftKey,JSON.stringify({lines:order.lines.map(line=>({id:line.id,qty:line.qty})),splits,note}));}catch{}},[draftKey,draftReady,splits,note,lineFingerprint]);
  const allowed = canWork("ALLOCATION") && ["approved", "allocated"].includes(order.status);
  useEffect(() => { if (!allowed) return; setPartsLocked(true); void Promise.all([rpc("cc_unit_stock", { p_order_id: order.id }), table("orders").select("id,status,invoices(id)").eq("parent_order_id", order.id).limit(500)]).then(([data, children]) => { if (children.error) throw children.error; setStock(asRows(data)); setPartsLocked(asRows<Record<string, unknown>>(children.data).some((child) => asRows(child["invoices"]).length > 0)); }).catch((cause) => setError(errorMessage(cause))); }, [allowed, order.id]);
  if (!allowed) return null;
  const complete = allocationComplete(order.lines, splits);
  const parts = allocationParts(splits);
  const scopedStock = stock.map((unit) => ({
    unit_id: String(unit["unit_id"]),
    products: asRows<Record<string, unknown>>(unit["products"]).map((product) => ({ product_id: String(product["product_id"]), free: Number(product["free"]) })),
  }));
  const sufficient = allocationStockSufficient(order.lines, splits, scopedStock) && !partsLocked;
  const update = (index: number, patch: Partial<SplitRow>) => setSplits((old) => old.map((row, i) => i === index ? { ...row, ...patch } : row));
  const save = async () => { if (!canWork("ALLOCATION") || !requireOnline() || !complete || !sufficient) return; setBusy(true); setError(null); try { await rpc("cc_allocate_order", { p_order_id: order.id, p_parts: parts, p_note: note.trim() || null }); if(draftKey) { try { sessionStorage.removeItem(draftKey); } catch {} } setDraftReady(false); toast.success(copy("saved")); await onSaved(); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <section className="team-action-card"><h2 className="font-display text-lg font-bold">{copy("allocation")}</h2><div className="mt-3 grid gap-3">{order.lines.map((line) => { const entries = splits.map((row, index) => ({ ...row, index })).filter((row) => row.line_id === line.id); return <div key={line.id} className="rounded-2xl border border-border p-3"><strong>{line.product_name}</strong><p className="text-xs text-muted-foreground">{line.pack_label} · {boxLabel(line.qty, lang)}</p>{entries.map((split, position) => { const unit = stock.find((row) => row["unit_id"] === split.unit_id); const product = asRows<Record<string, unknown>>(unit?.["products"]).find((row) => row["product_id"] === line.product_id); return <div key={split.index} className="mt-3 grid grid-cols-[1fr_5.5rem] gap-2"><TeamSelect aria-label={copy("plant")} value={split.unit_id} onChange={(e) => update(split.index, { unit_id: e.target.value })}><option value="">{copy("choosePlant")}</option>{stock.map((row) => <option key={String(row["unit_id"])} value={String(row["unit_id"])}>{String(row["unit"] ?? row["name"] ?? "—")}</option>)}</TeamSelect><TeamInput aria-label={copy("quantity")} type="number" min={0} value={split.qty} onChange={(e) => update(split.index, { qty: Number(e.target.value) })} /><p className={`text-xs ${product && numeric(product["free"]) < split.qty ? "text-destructive" : "text-muted-foreground"}`}>{copy("freeStock")}: {product ? numeric(product["free"]) : "—"}</p>{position > 0 && <button type="button" aria-label={copy("removeSplit")} className="justify-self-end text-destructive" onClick={() => setSplits((old) => old.filter((_, index) => index !== split.index))}><Trash2 className="h-4 w-4" /></button>}</div>; })}<TeamButton variant="ghost" className="mt-2 px-0" onClick={() => setSplits((old) => [...old, { line_id: line.id, unit_id: "", qty: 0 }])}><Split className="mr-1 inline h-4 w-4" />{copy("split")}</TeamButton></div>; })}<TeamField label={copy("note")} optional><TeamTextarea value={note} onChange={(e) => setNote(e.target.value)} /></TeamField>{complete && !sufficient && <p className="text-sm font-semibold text-destructive">{copy("freeStock")}: 0</p>}<TeamButton disabled={!complete || !sufficient || busy || !online} onClick={() => void save()}>{busy ? copy("loading") : copy("allot")}</TeamButton></div><ActionError error={error} /></section>;
}

type Shipment = { vehicle_no: string; driver_name: string; driver_mobile: string; transporter_name: string; transporter_id: string | null; lr_no: string; reason?: string };

export function DispatchForm({ order, onSaved }: { order: TeamOrder; onSaved: () => Promise<void> }) {
  const { staff } = useTeamAuth();
  const { canWork } = useWorkspace();
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const initial: Shipment = { vehicle_no: order.shipment?.vehicle_no ?? "", driver_name: order.shipment?.driver_name ?? "", driver_mobile: order.shipment?.driver_mobile ?? "", transporter_name: order.shipment?.transporter_name ?? "", transporter_id: order.shipment?.transporter_id ?? null, lr_no: order.shipment?.lr_no ?? "", reason: "" };
  const [shipment, setShipment] = useState<Shipment>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gspMode, setGspMode] = useState("test");
  const canChange = canWork("DISPATCH");
  const dispatched = order.status === "dispatched" || order.invoices.length > 0;
  const gateOut = order.invoices.some((invoice) => invoice.gate_out_at);
  useEffect(() => { if (order.company_id) void table("app_settings").select("gsp_mode").eq("company_id", order.company_id).maybeSingle().then(({ data }) => setGspMode(String(data?.gsp_mode ?? "test"))); }, [order.company_id]);
  if (!canChange || !dispatchEditable(order.status, gateOut)) return null;
  const save = async (changeOnly: boolean) => { if (!requireOnline() || !shipmentValid(order.delivery_mode === "pickup", shipment) || (changeOnly && !shipment.reason?.trim())) return; setBusy(true); setError(null); try { if (changeOnly) await rpc("cc_update_dispatch_vehicle", { p_order_id: order.id, p: shipment }); else { await rpc("cc_set_shipment", { p_order_ids: [order.id], p: shipment }); await rpc("cc_mark_ready_to_deliver", { p_order_id: order.id }); } toast.success(copy("saved")); await onSaved(); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <section className="team-action-card"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-lg font-bold">{dispatched ? copy("changeVehicle") : copy("makeBill")}</h2><span className="chip bg-secondary/10 text-primary">{copy(gspMode === "live" ? "gstLive" : "gstTest")}</span></div>{dispatched && <DocumentChips order={order} />}{(!dispatched || !gateOut) && <div className="mt-3 grid gap-3">{(["vehicle_no", "driver_name", "driver_mobile", "transporter_name", "lr_no"] as const).map((key) => <TeamField key={key} label={copy(key === "vehicle_no" ? "vehicleNo" : key === "driver_name" ? "driverName" : key === "driver_mobile" ? "driverMobile" : key === "transporter_name" ? "transporter" : "lrNo")}><TeamInput value={shipment[key] ?? ""} inputMode={key === "driver_mobile" ? "numeric" : undefined} onChange={(e) => setShipment((old) => ({ ...old, [key]: key === "vehicle_no" ? e.target.value.toUpperCase().replace(/\s/g, "") : key === "driver_mobile" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value, ...(key === "transporter_name" ? shipmentTransporterEdit(e.target.value) : {}) }))} /></TeamField>)}{dispatched && <TeamField label={copy("reason")}><TeamTextarea value={shipment.reason} onChange={(e) => setShipment((old) => ({ ...old, reason: e.target.value }))} /></TeamField>}<TeamButton disabled={busy || !online || !shipmentValid(order.delivery_mode === "pickup", shipment) || (dispatched && !shipment.reason?.trim())} onClick={() => void save(dispatched)}>{busy ? copy("loading") : dispatched ? copy("changeVehicle") : copy("makeBill")}</TeamButton></div>}{dispatched && gateOut && <p className="mt-3 text-sm text-muted-foreground">{copy("changeVehicle")}: {order.invoices.find((invoice) => invoice.gate_out_at)?.gate_out_at}</p>}<ActionError error={error} /></section>;
}

function DocumentChips({ order }: { order: TeamOrder }) {
  const { copy } = useTeamCopy();
  const invoice = order.invoices[0];
  if (!invoice) return null;
  return <div className="mt-3 flex flex-wrap gap-2"><span className="chip bg-secondary/10 text-primary">{copy("bill")}: {invoice.invoice_no}</span><span className={`chip ${invoice.irn ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{copy("eInvoice")}</span><span className={`chip ${invoice.eway_bill_no ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{copy("ewayBill")}</span><span className="chip bg-muted text-muted-foreground">{copy("challan")}: {invoice.challan_no ?? "—"}</span>{invoice.pdf_path && <div className="flex w-full gap-2"><TeamButton variant="outline" onClick={() => void openBill(invoice.id, invoice.pdf_path ?? "", false)}><ExternalLink className="mr-1 inline h-4 w-4" />{copy("billPdf")}</TeamButton><TeamButton variant="outline" onClick={() => void openBill(invoice.id, invoice.pdf_path ?? "", true)}><Share2 className="mr-1 inline h-4 w-4" />{copy("share")}</TeamButton><TeamButton variant="outline" onClick={() => void printBill(invoice.id, invoice.pdf_path ?? "")}><Printer className="mr-1 inline h-4 w-4" />{copy("print")}</TeamButton></div>}</div>;
}

async function signedBill(id: string, path: string): Promise<string> {
  const { data, error } = await supabase.storage.from("bills").createSignedUrl(path, 300);
  if (error) throw new Error(error.message);
  if (!data.signedUrl) throw new Error(`Bill PDF ${id} is unavailable`);
  return data.signedUrl;
}
async function openBill(id: string, path: string, share: boolean) { try { const url = await signedBill(id, path); if (share) await shareText("Sunrich bill", id, url); else await openExternal(url); } catch (cause) { toast.error(errorMessage(cause)); } }
async function printBill(id: string, path: string) { try { const url = await signedBill(id, path); const win = window.open(url, "_blank"); win?.addEventListener("load", () => win.print()); } catch (cause) { toast.error(errorMessage(cause)); } }

export function DeliveryForm({ order, onSaved }: { order: TeamOrder; onSaved: () => Promise<void> }) {
  const { staff } = useTeamAuth();
  const { canWork } = useWorkspace();
  const uploading = usePhotoUploading();
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [photo, setPhoto] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [receiver, setReceiver] = useState("");
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"delivered" | "failed">("delivered");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!canWork("DELIVERY") || order.status !== "dispatched") return null;
  const save = async () => { if (uploading || busy || !canWork("DELIVERY") || !requireOnline() || (mode === "failed" && !reason.trim())) return; setBusy(true); setError(null); try { if (mode === "delivered") await rpc("cc_mark_delivered", { p_order_id: order.id, p_pod_photo_path: photo, p_note: [receiver.trim() && `${copy("receiverName")}: ${receiver.trim()}`, note.trim()].filter(Boolean).join(" · ") || null }); else await rpc("cc_mark_not_delivered", { p_order_id: order.id, p_reason: reason.trim() }); toast.success(copy("saved")); await onSaved(); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <section className="team-action-card"><TeamChips value={mode} onChange={(value) => setMode(value as "delivered" | "failed")} items={[{ value: "delivered", label: copy("markDelivered") }, { value: "failed", label: copy("notDelivered") }]} />{mode === "delivered" ? <div className="mt-3 grid gap-3"><PhotoInput userId={staff?.id ?? ""} kind="pod" label={copy("deliveryPhoto")} value={photo} onChange={setPhoto} /><TeamField label={copy("receiverName")}><TeamInput value={receiver} onChange={(e) => setReceiver(e.target.value)} /></TeamField><TeamField label={copy("note")} optional><TeamTextarea value={note} onChange={(e) => setNote(e.target.value)} /></TeamField></div> : <TeamField label={copy("reason")}><TeamTextarea value={reason} onChange={(e) => setReason(e.target.value)} /></TeamField>}<TeamButton className="mt-3 w-full" variant={mode === "failed" ? "danger" : "primary"} disabled={busy || !online || (mode === "failed" && !reason.trim())} onClick={() => void save()}>{busy ? copy("loading") : copy(mode === "delivered" ? "markDelivered" : "notDelivered")}</TeamButton><ActionError error={error} /></section>;
}

export function PaymentMethodForm({ order, onSaved }: { order: TeamOrder; onSaved: () => Promise<void> }) {
  const { staff } = useTeamAuth();
  const { canWork, tabs, permissions } = useWorkspace();
  const allowed = canWork("FINANCE") && canDecideFinance(tabs, permissions) && order.status === "payment_submitted";
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [method, setMethod] = useState(order.payment_method || order.payment_mode || "credit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!allowed) return null;
  const save = async () => { if (!allowed || !requireOnline()) return; setBusy(true); try { await rpc("cc_finance_change_method", { p_order_id: order.id, p_method: method, p_note: null }); toast.success(copy("saved")); await onSaved(); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <section className="team-action-card"><TeamField label={copy("paymentMethod")}><TeamSelect value={method} onChange={(e) => setMethod(e.target.value)}>{["credit", "cash", "upi", "bank", "cheque"].map((value) => <option key={value} value={value}>{copy(value === "credit" ? "creditMode" : value)}</option>)}</TeamSelect></TeamField><TeamButton className="mt-3 w-full" disabled={busy || !online || method === (order.payment_method || order.payment_mode)} onClick={() => void save()}>{copy("save")}</TeamButton><ActionError error={error} /></section>;
}

export function CancelOrder({ order, onSaved }: { order: TeamOrder; onSaved: () => Promise<void> }) {
  const { staff } = useTeamAuth();
  const { canWork } = useWorkspace();
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const allowed = canWork("SALES") && ["quote_requested", "quote_sent", "quote_accepted", "quote_rejected", "quote_expired", "cancelled", "payment_submitted", "payment_rejected"].includes(order.status) && order.status !== "cancelled";
  if (!allowed) return null;
  const save = async () => { if (!requireOnline() || !reason.trim()) return; try { await rpc("cancel_order", { p_order_id: order.id, p_reason: reason.trim() }); toast.success(copy("saved")); setOpen(false); await onSaved(); } catch (cause) { setError(errorMessage(cause)); } };
  return <div className="mt-3">{!open ? <TeamButton variant="outline" onClick={() => setOpen(true)}>{copy("cancelOrder")}</TeamButton> : <div className="rounded-xl border border-destructive/30 p-3"><TeamField label={copy("reason")}><TeamTextarea value={reason} onChange={(e) => setReason(e.target.value)} /></TeamField><div className="mt-2 flex gap-2"><TeamButton variant="outline" onClick={() => setOpen(false)}>{copy("back")}</TeamButton><TeamButton variant="danger" disabled={!reason.trim() || !online} onClick={() => void save()}>{copy("cancelOrder")}</TeamButton></div></div>}<ActionError error={error} /></div>;
}
