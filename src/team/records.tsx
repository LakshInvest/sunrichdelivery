import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { istToday } from "@/lib/ist";
import { asRows, errorMessage, one, rpc, table } from "@/team/rpc";
import { dateIN, dateTimeIN, money, monthRange } from "@/team/format";
import { availableModules } from "@/team/modules";
import { useWorkspace } from "@/team/workspace";
import { TeamButton, TeamChips, TeamEmpty, TeamError, TeamField, TeamInput, TeamSelect, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";
import { OrdersPage } from "@/team/orders";
import { StatusPill } from "@/team/cards";
import { Approvals } from "@/team/home";

type RecordKind = "customers" | "bills" | "receipts" | "tickets";
type Row = Record<string, unknown>;
const CONFIG = {
  customers: { title: "Customers", table: "customers", select: "id,business_name,contact_name,mobile,city,status,customer_code", date: "created_at" },
  bills: { title: "Bills", table: "invoices", select: "id,invoice_no,invoice_date,order_id,customer_id,business_name,customer_name,grand_total,amount_paid,status", date: "invoice_date" },
  receipts: { title: "Receipts", table: "receipts", select: "*,customer:customers(business_name,contact_name),allocations:receipt_allocations(amount,invoice:invoices(invoice_no),opening:customer_opening_balances(as_of))", date: "receipt_date" },
  tickets: { title: "Tickets", table: "customer_queries", select: "*,customer:customers(business_name,contact_name)", date: "created_at" },
} as const;
export function RecordsPage({ kind }: { kind: RecordKind }) {
  const { tabs, permissions } = useWorkspace();
  const config = CONFIG[kind];
  const [rows, setRows] = useState<Row[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [range, setRange] = useState(monthRange("thisMonth"));
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const load = useCallback(async () => {
    try {
      let request = table(config.table).select(config.select, { count: "exact" }).order(config.date, { ascending: false }).order("id").range(page * 50, page * 50 + 49);
      if (kind === "bills" || kind === "receipts") request = request.gte(config.date, range.from).lte(config.date, range.to);
      if (filter !== "all") request = request.eq("status", filter);
      const clean = query.trim().replace(/[(),]/g, " ");
      if (clean) {
        const fields = kind === "customers" ? ["business_name", "contact_name", "mobile", "customer_code"] : kind === "bills" ? ["invoice_no", "business_name", "customer_name"] : kind === "tickets" ? ["subject"] : ["receipt_no"];
        request = request.or(fields.map((field) => `${field}.ilike.%${clean}%`).join(","));
      }
      const result = await request;
      if (result.error) throw result.error;
      setRows(asRows(result.data)); setCount(result.count ?? 0); setError(null);
    } catch (cause) { setError(errorMessage(cause)); }
  }, [config, kind, range.from, range.to, filter, query, page]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 200); return () => window.clearTimeout(timer); }, [load]);
  useLiveRefresh(load, [{ table: config.table }], `team-records-${kind}`, undefined, 30_000);
  const filters = kind === "tickets" ? ["all", "open", "in_progress", "answered", "closed"] : kind === "customers" ? ["all", "active", "pending_approval", "blocked"] : kind === "bills" ? ["all", "issued", "paid", "cancelled"] : [];
  return <TeamShell title={config.title} back onRefresh={load} active="work"><div className="grid gap-3"><TeamInput placeholder={`Search ${config.title.toLowerCase()}`} aria-label="Search records" value={query} onChange={(e) => { setPage(0); setQuery(e.target.value); }} />{(kind === "bills" || kind === "receipts") && <div className="grid grid-cols-2 gap-3"><TeamField label="From"><TeamInput type="date" value={range.from} onChange={(e) => { setPage(0); setRange({ ...range, from: e.target.value }); }} /></TeamField><TeamField label="To"><TeamInput type="date" value={range.to} onChange={(e) => { setPage(0); setRange({ ...range, to: e.target.value }); }} /></TeamField></div>}{filters.length > 0 && <TeamChips value={filter} onChange={(value) => { setFilter(value); setPage(0); }} items={filters.map((value) => ({ value, label: value.replaceAll("_", " ") }))} />}</div>{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{rows === null && !error ? <div className="mt-4"><TeamSkeleton /></div> : <div className="mt-4 grid gap-3 md:grid-cols-2">{rows?.map((row) => <RecordCard key={String(row["id"])} kind={kind} row={row} />)}</div>}{rows?.length === 0 && <TeamEmpty title="No records found" />}<div className="mt-4 flex items-center justify-between gap-3"><TeamButton variant="outline" disabled={page === 0} onClick={() => setPage((old) => old - 1)}>Previous</TeamButton><span className="text-xs text-muted-foreground">{count ? `${page * 50 + 1}–${Math.min((page + 1) * 50, count)} of ${count}` : "0 records"}</span><TeamButton variant="outline" disabled={(page + 1) * 50 >= count} onClick={() => setPage((old) => old + 1)}>Next</TeamButton></div>{kind === "customers" && permissions.includes("approvals:approve") && (tabs["customers"] === "edit" || tabs["customers"] === "delete") && <Approvals />}</TeamShell>;
}
function RecordCard({ kind, row }: { kind: RecordKind; row: Row }) {
  const customer = one(row["customer"] as Row | Row[] | null);
  const title = kind === "customers" ? row["business_name"] || row["contact_name"] : kind === "bills" ? row["invoice_no"] : kind === "receipts" ? row["receipt_no"] : row["subject"];
  const name = kind === "customers" ? [row["mobile"], row["city"]].filter(Boolean).join(" · ") : row["business_name"] || row["customer_name"] || customer?.["business_name"] || customer?.["contact_name"];
  const content = <><div className="flex items-start justify-between gap-3"><strong className="min-w-0 break-words">{String(title || "—")}</strong>{typeof row["status"] === "string" && <StatusPill status={row["status"]} />}</div><p className="mt-2 text-sm text-muted-foreground">{String(name || "")}</p>{kind === "bills" && <div className="mt-3 flex justify-between text-sm"><strong>{money(row["grand_total"])}</strong><span>Due {money(Number(row["grand_total"] ?? 0) - Number(row["amount_paid"] ?? 0))}</span></div>}{kind === "receipts" && <><p className="mt-3 flex justify-between font-semibold"><span>{String(row["mode"] ?? "")}</span>{money(row["amount"])}</p>{asRows<Row>(row["allocations"]).map((allocation, index) => { const invoice = one(allocation["invoice"] as Row | Row[] | null); const opening = one(allocation["opening"] as Row | Row[] | null); return <p key={index} className="mt-2 flex justify-between gap-2 text-xs"><span>{String(invoice?.["invoice_no"] ?? (opening ? `Opening ${dateIN(String(opening["as_of"]))}` : "On account"))}</span>{money(allocation["amount"])}</p>; })}</>}<p className="mt-2 text-xs text-muted-foreground">{dateIN(String(row["invoice_date"] ?? row["receipt_date"] ?? row["created_at"] ?? ""))}</p></>;
  if (kind === "customers") return <Link to="/stores/$storeId" params={{ storeId: String(row["id"]) }} className="team-card p-4">{content}</Link>;
  if (kind === "tickets") return <Link to="/tickets/$ticketId" params={{ ticketId: String(row["id"]) }} className="team-card p-4">{content}</Link>;
  if (kind === "bills" && typeof row["order_id"] === "string") return <Link to="/orders/$orderId" params={{ orderId: row["order_id"] }} className="team-card p-4">{content}</Link>;
  return <article className="team-card p-4">{content}</article>;
}
export function AllOrdersPage() { return <OrdersPage allOrders />; }
export function ReportsPage() {
  const [range, setRange] = useState(monthRange("thisMonth"));
  const [kind, setKind] = useState("sales");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      if (kind === "outstanding") setRows(asRows(await rpc("ageing_report", { p_as_of: range.to })));
      else {
        const { data, error: failure } = await table("invoices").select("invoice_date,business_name,customer_name,grand_total,amount_paid,status,lines:invoice_lines(description,qty,line_total),nd:customers!invoices_customer_id_fkey!inner(is_demo)").eq("nd.is_demo", false).neq("status", "cancelled").gte("invoice_date", range.from).lte("invoice_date", range.to).order("invoice_date").limit(1000);
        if (failure) throw failure;
        const grouped = new Map<string, number>();
        for (const invoice of asRows<Row>(data)) {
          if (kind === "products") for (const line of asRows<Row>(invoice["lines"])) { const name = String(line["description"] ?? "—"); grouped.set(name, (grouped.get(name) ?? 0) + Number(line["line_total"] ?? 0)); }
          else { const name = String(invoice["business_name"] || invoice["customer_name"] || "—"); grouped.set(name, (grouped.get(name) ?? 0) + Number(invoice["grand_total"] ?? 0)); }
        }
        setRows([...grouped].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total));
      }
      setError(null);
    } catch (cause) { setError(errorMessage(cause)); }
  }, [range.from, range.to, kind]);
  useEffect(() => { void load(); }, [load]);
  return <TeamShell title="Reports" back onRefresh={load} active="work"><TeamChips value={kind} onChange={setKind} items={[{ value: "sales", label: "Sales by customer" }, { value: "products", label: "Sales by product" }, { value: "outstanding", label: "Outstanding ageing" }]} /><div className="mt-4 grid grid-cols-2 gap-3"><TeamField label="From"><TeamInput type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></TeamField><TeamField label="To"><TeamInput type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></TeamField></div>{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}{rows === null && !error ? <TeamSkeleton /> : <div className="mt-4 grid gap-3">{rows?.map((row, index) => <article key={index} className="team-card p-4"><p className="flex justify-between gap-3"><strong>{String(row["name"] ?? row["customer_name"] ?? "—")}</strong><strong>{money(row["total"] ?? row["total_due"])}</strong></p>{kind === "outstanding" && <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">{[["not_due", "Not due"], ["d0_30", "0–30 days"], ["d31_60", "31–60 days"], ["d61_90", "61–90 days"], ["d90_plus", "90+ days"]].map(([key, label]) => <div key={key}><dt className="text-muted-foreground">{label}</dt><dd>{money(key ? row[key] : 0)}</dd></div>)}</dl>}</article>)}</div>}{rows?.length === 0 && <TeamEmpty title="No report records" />}</TeamShell>;
}
export function TicketPage({ ticketId }: { ticketId: string }) {
  const { tabs, permissions } = useWorkspace();
  const { online, requireOnline } = useOnlineAction();
  const allowed = (tabs["tickets"] === "edit" || tabs["tickets"] === "delete") && (permissions.includes("queries:edit") || permissions.includes("queries:create"));
  const [ticket, setTicket] = useState<Row | null>(null);
  const [messages, setMessages] = useState<Row[]>([]);
  const [staff, setStaff] = useState<{ id: string; full_name: string }[]>([]);
  const [status, setStatus] = useState("open");
  const [assigned, setAssigned] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const [record, thread, people] = await Promise.all([table("customer_queries").select("*,customer:customers(business_name,contact_name)").eq("id", ticketId).maybeSingle(), table("customer_query_messages").select("id,body,sender_type,created_at").eq("query_id", ticketId).order("created_at").limit(500), table("user_profiles").select("id,full_name").eq("user_type", "staff").eq("is_active", true).order("full_name").limit(500)]);
      if (record.error || thread.error || people.error) throw record.error ?? thread.error ?? people.error;
      if (!record.data) throw new Error("This ticket is not available to your account.");
      setTicket(record.data); setMessages(asRows(thread.data)); setStaff(people.data ?? []); setStatus(record.data.status); setAssigned(record.data.assigned_to ?? ""); setError(null);
    } catch (cause) { setError(errorMessage(cause)); }
  }, [ticketId]);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "customer_queries", filter: `id=eq.${ticketId}` }, { table: "customer_query_messages", filter: `query_id=eq.${ticketId}` }], `team-ticket-${ticketId}`, undefined, 30_000);
  const save = async (reply: boolean) => {
    if (!allowed || !requireOnline() || (reply && !message.trim()) || ticket?.["status"] === "closed") return;
    setBusy(true); setError(null);
    try { if (reply) await rpc("reply_query", { p_query_id: ticketId, p_message: message.trim() }); else await rpc("cc_update_ticket", { p_ticket_id: ticketId, p_status: status, p_assigned_to: assigned || null }); setMessage(""); await load(); toast.success("Saved"); }
    catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); }
  };
  return <TeamShell title={String(ticket?.["subject"] ?? "Ticket")} back onRefresh={load} active="work">{error && <TeamError message={error} onRetry={() => void load()} />}{!ticket && !error ? <TeamSkeleton /> : ticket && <><StatusPill status={String(ticket["status"])} /><p className="mt-2 text-sm">{String(ticket["subject"])}</p><div className="mt-4 grid gap-3">{messages.map((row) => <article key={String(row["id"])} className="team-card p-4"><p className="whitespace-pre-wrap text-sm">{String(row["body"] ?? "")}</p><p className="mt-2 text-xs text-muted-foreground">{String(row["sender_type"])} · {dateTimeIN(String(row["created_at"]))}</p></article>)}</div>{allowed && ticket["status"] !== "closed" && <div className="mt-4 grid gap-3"><TeamField label="Status"><TeamSelect value={status} onChange={(e) => setStatus(e.target.value)}>{["open", "in_progress", "closed"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</TeamSelect></TeamField><TeamField label="Assigned to"><TeamSelect value={assigned} onChange={(e) => setAssigned(e.target.value)}><option value="">Unassigned</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.full_name}</option>)}</TeamSelect></TeamField><TeamButton disabled={busy || !online} onClick={() => void save(false)}>Save ticket</TeamButton><TeamField label="Reply"><TeamTextarea value={message} onChange={(e) => setMessage(e.target.value)} /></TeamField><TeamButton disabled={busy || !online || !message.trim()} onClick={() => void save(true)}>Send reply</TeamButton></div>}</>}</TeamShell>;
}
