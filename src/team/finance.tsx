import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { istToday } from "@/lib/ist";
import { StatusPill } from "@/team/cards";
import { useTeamCopy } from "@/team/copy";
import { fetchFirms, fetchPaymentProofs, type PaymentProof, type StoreRow } from "@/team/data";
import { canRecordReceipt } from "@/team/policy";
import { useWorkspace } from "@/team/workspace";
import { dateIN, money } from "@/team/format";
import { receiptAllocation, type OpenBill } from "@/team/parity-policy";
import { asRows, errorMessage, rpc, table } from "@/team/rpc";
import { TeamButton, TeamChips, TeamEmpty, TeamError, TeamField, TeamInput, TeamSelect, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";

export function FinanceWork() {
  const { canWork, tabs, permissions } = useWorkspace();
  const canReceipt = canWork("FINANCE") && canRecordReceipt(tabs, permissions);
  const { copy } = useTeamCopy();
  const [tab, setTab] = useState("verify");
  const [proofs, setProofs] = useState<PaymentProof[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setProofs(await fetchPaymentProofs()); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, []);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "payment_proofs" }, { table: "orders" }, { table: "invoices" }], "team-finance", undefined, 30_000);
  return <TeamShell title={copy("work")} active="work" onRefresh={load}><TeamChips value={tab} onChange={setTab} items={[{ value: "verify", label: `${copy("paymentsVerify")} · ${proofs?.length ?? "…"}` }, { value: "outstanding", label: copy("outstanding") }, ...(canReceipt ? [{ value: "receipt", label: copy("recordReceipt") }] : [])]} />{tab === "verify" && <div className="mt-4">{error && <TeamError message={error} onRetry={() => void load()} />}{proofs === null && !error ? <TeamSkeleton /> : <div className="grid gap-3 md:grid-cols-2">{proofs?.map((proof) => <Link key={proof.id} to="/payments/$proofId" params={{ proofId: proof.id }} className="team-card block p-4"><div className="flex items-start justify-between gap-3"><div><strong>{proof.customer?.business_name || proof.customer?.contact_name || proof.order?.business_name || "—"}</strong><p className="mt-1 text-xs text-muted-foreground">{proof.order?.order_no || proof.reference || "—"}</p></div><StatusPill status={proof.status} /></div><div className="mt-3 flex justify-between gap-3"><strong className="font-display text-xl text-primary">{money(proof.amount)}</strong>{proof.order && proof.amount < proof.order.grand_total && <span className="text-sm font-semibold text-destructive">{copy("shortBy", { amount: money(proof.order.grand_total - proof.amount) })}</span>}</div><p className="mt-2 text-sm text-muted-foreground">{proof.method} · {proof.reference || "—"} · {dateIN(proof.paid_on)}</p></Link>)}</div>}{proofs?.length === 0 && <TeamEmpty title={copy("emptyQueue")} body={copy("emptyQueueBody")} />}</div>}{tab === "outstanding" && <Outstanding />}{tab === "receipt" && canReceipt && <ReceiptForm />}</TeamShell>;
}

function Outstanding() {
  const { copy } = useTeamCopy();
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setRows(asRows(await rpc("cc_outstanding_as_on", { p_date: istToday(), p_firm_id: null }))); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, []);
  useEffect(() => { void load(); }, [load]);
  const filtered = (rows ?? []).filter((row) => String(row["customer_name"] ?? "").toLowerCase().includes(query.toLowerCase()));
  return <div className="mt-4"><TeamInput placeholder={copy("search")} value={query} onChange={(e) => setQuery(e.target.value)} />{error && <TeamError message={error} onRetry={() => void load()} />}{rows === null && !error ? <TeamSkeleton /> : <div className="mt-3 grid gap-3">{filtered.map((row) => <Link key={String(row["customer_id"])} to="/stores/$storeId" params={{ storeId: String(row["customer_id"]) }} className="team-card flex items-center justify-between gap-3 p-4"><div><strong>{String(row["customer_name"] ?? "—")}</strong><p className="text-xs text-muted-foreground">{copy("due90")}: {money(row["due_90_plus"])}</p></div><strong className="text-destructive">{money(row["total_due"])}</strong></Link>)}</div>}{rows?.length === 0 && <TeamEmpty title={copy("noResults")} />}</div>;
}

type Firm = { id: string; short_name: string | null; legal_name: string };
type Bank = { id: string; bank_name: string; account_number: string; is_default: boolean };

function ReceiptForm() {
  const { copy } = useTeamCopy();
  const { online, requireOnline } = useOnlineAction();
  const { canWork, tabs, permissions } = useWorkspace();
  const canReceipt = canWork("FINANCE") && canRecordReceipt(tabs, permissions);
  const [query, setQuery] = useState("");
  const [customers, setCustomers] = useState<StoreRow[]>([]);
  const [customer, setCustomer] = useState<StoreRow | null>(null);
  const [firms, setFirms] = useState<Firm[]>([]);
  const [firmId, setFirmId] = useState("");
  const [banks, setBanks] = useState<Bank[]>([]);
  const [bankId, setBankId] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("cash");
  const [date, setDate] = useState(istToday());
  const [reference, setReference] = useState("");
  const [chequeNo, setChequeNo] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [chequeBank, setChequeBank] = useState("");
  const [notes, setNotes] = useState("");
  const [bills, setBills] = useState<Record<string, unknown>[]>([]);
  const [manual, setManual] = useState(false);
  const [allocations, setAllocations] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void fetchFirms().then((rows) => { setFirms(rows); if (rows.length === 1) setFirmId(rows[0]?.id ?? ""); }).catch((cause) => setError(errorMessage(cause))); }, []);
  useEffect(() => { if (query.trim().length < 2 || customer) { setCustomers([]); return; } const timer = window.setTimeout(() => { const like = `%${query.trim()}%`; void table("customers").select("id,business_name,contact_name,mobile,city").or(`business_name.ilike.${like},contact_name.ilike.${like},mobile.ilike.${like}`).eq("status", "active").limit(8).then(({ data, error: e }) => { if (e) setError(e.message); else setCustomers(((data ?? []) as StoreRow[]).map((row) => ({ ...row, business_name: row.business_name || row.contact_name || "—" }))); }); }, 250); return () => window.clearTimeout(timer); }, [query, customer]);
  useEffect(() => { if (!firmId) { setBanks([]); return; } void table("firm_bank_accounts").select("id,bank_name,account_number,is_default").eq("firm_id", firmId).eq("is_active", true).then(({ data, error: e }) => { if (e) setError(e.message); else { const rows = (data ?? []) as Bank[]; setBanks(rows); setBankId((rows.find((row) => row.is_default) ?? rows[0])?.id ?? ""); } }); }, [firmId]);
  useEffect(() => { setAllocations({}); if (!customer || !firmId) { setBills([]); return; } void rpc("customer_open_bills", { p_customer_id: customer.id, p_firm_id: firmId }).then((data) => setBills(asRows(data))).catch((cause) => setError(errorMessage(cause))); }, [customer, firmId]);
  const allocationPlan = receiptAllocation(bills as OpenBill[], allocations, Number(amount));
  const valid = (!manual || allocationPlan.valid) && customer && firmId && Number(amount) > 0 && (!(["upi", "bank"].includes(mode)) || reference.trim()) && (mode !== "cheque" || chequeNo.trim());
  const save = async () => { if (!canReceipt || !requireOnline() || !valid || !customer) return; setBusy(true); setError(null); try { const answer = await rpc<Record<string, unknown>>("record_receipt", { p_customer_id: customer.id, p_firm_id: firmId, p_mode: mode, p_amount: Number(amount), p_date: date, ...(manual ? { p_allocations: allocationPlan.allocations } : {}), ...(reference.trim() ? { p_reference: reference.trim() } : {}), ...(bankId ? { p_bank_account_id: bankId } : {}), ...(mode === "cheque" ? { p_cheque_no: chequeNo.trim(), ...(chequeDate ? { p_cheque_date: chequeDate } : {}), ...(chequeBank.trim() ? { p_cheque_bank: chequeBank.trim() } : {}) } : {}), ...(notes.trim() ? { p_notes: notes.trim() } : {}) }); toast.success(`${copy("receiptSaved")} · ${String(answer["receipt_no"] ?? answer["receipt_id"] ?? "")}`); setAmount(""); setReference(""); setChequeNo(""); setNotes(""); setAllocations({}); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <div className="mt-4 grid gap-3">{!customer ? <><TeamField label={copy("customer")}><TeamInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={copy("search")} /></TeamField><div className="grid gap-2">{customers.map((row) => <button key={row.id} type="button" className="team-card min-h-12 p-3 text-left" onClick={() => setCustomer(row)}>{row.business_name}<span className="block text-xs text-muted-foreground">{row.mobile} · {row.city}</span></button>)}</div></> : <section className="team-card p-4"><div className="flex items-center justify-between gap-3"><strong>{customer.business_name}</strong><TeamButton variant="ghost" onClick={() => { setCustomer(null); setQuery(""); }}>{copy("back")}</TeamButton></div><p className="text-sm text-muted-foreground">{copy("openBills")}: {bills.length} · {money(bills.reduce((sum, bill) => sum + Number(bill["balance"] ?? 0), 0))}</p></section>}<TeamField label={copy("firm")}><TeamSelect value={firmId} onChange={(e) => setFirmId(e.target.value)}><option value="">{copy("firm")}</option>{firms.map((firm) => <option key={firm.id} value={firm.id}>{firm.short_name || firm.legal_name}</option>)}</TeamSelect></TeamField><TeamField label={copy("amount")}><TeamInput type="number" min="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></TeamField><TeamField label={copy("mode")}><TeamSelect value={mode} onChange={(e) => setMode(e.target.value)}>{["cash", "upi", "bank", "cheque"].map((value) => <option key={value} value={value}>{copy(value)}</option>)}</TeamSelect></TeamField><TeamField label={copy("date")}><TeamInput type="date" value={date} onChange={(e) => setDate(e.target.value)} /></TeamField>{["upi", "bank"].includes(mode) && <TeamField label={copy("utr")}><TeamInput value={reference} onChange={(e) => setReference(e.target.value)} /></TeamField>}{banks.length > 0 && <TeamField label={copy("bankAccount")}><TeamSelect value={bankId} onChange={(e) => setBankId(e.target.value)}>{banks.map((bank) => <option key={bank.id} value={bank.id}>{bank.bank_name} · {bank.account_number.slice(-4)}</option>)}</TeamSelect></TeamField>}{mode === "cheque" && <><TeamField label={copy("cheque")}><TeamInput value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} /></TeamField><TeamField label={copy("date")}><TeamInput type="date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} /></TeamField><TeamField label={copy("bank")}><TeamInput value={chequeBank} onChange={(e) => setChequeBank(e.target.value)} /></TeamField></>}<TeamChips value={manual ? "manual" : "automatic"} onChange={(value) => setManual(value === "manual")} items={[{value:"automatic",label:"Oldest bills first"},{value:"manual",label:"Choose bills"}]} />{manual && bills.map((bill) => <TeamField key={String(bill["ref_id"])} label={`${String(bill["ref_no"] || "Bill")} · Due ${money(bill["balance"])}`}><TeamInput type="number" min="0" max={Number(bill["balance"])} step="0.01" value={allocations[String(bill["ref_id"])] ?? ""} onChange={(e) => setAllocations((old) => ({...old,[String(bill["ref_id"])]:e.target.value}))} /></TeamField>)}{manual && !allocationPlan.valid && <p className="text-sm text-destructive">Allocation must stay within bill balances and the receipt amount.</p>}<TeamField label={copy("note")} optional><TeamTextarea value={notes} onChange={(e) => setNotes(e.target.value)} /></TeamField><TeamButton disabled={!valid || busy || !online} onClick={() => void save()}>{busy ? copy("loading") : copy("recordReceipt")}</TeamButton>{error && <TeamError message={error} />}</div>;
}
