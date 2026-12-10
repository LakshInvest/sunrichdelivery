import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { istToday } from "@/lib/ist";
import { asRows, errorMessage, rpc, table } from "@/team/rpc";
import { money, dateIN } from "@/team/format";
import { ExportControls } from "@/team/export-controls";
import { TeamEmpty, TeamError, TeamField, TeamInput, TeamSelect, TeamShell, TeamSkeleton } from "@/team/shell";
import { visible } from "@/team/policy";
import { useWorkspace } from "@/team/workspace";

export function OutstandingPage() {
  const { permissions, tabs } = useWorkspace();
  const canRead = visible(tabs, "finance");
  const [date, setDate] = useState(istToday());
  const [firm, setFirm] = useState("");
  const [firms, setFirms] = useState<Record<string, unknown>[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { if (!canRead) return; setRows(null); try {
    const [data, result] = await Promise.all([rpc("cc_outstanding_as_on", { p_date: date, p_firm_id: firm || null }), table("firms").select("id,short_name,legal_name").order("legal_name")]);
    if (result.error) throw result.error; setRows(asRows(data)); setFirms(asRows(result.data)); setError(null);
  } catch (cause) { setError(errorMessage(cause)); } }, [date, firm, canRead]);
  useEffect(() => { void load(); }, [load]);
  const filtered = rows?.filter(row => String(row["customer_name"] ?? "").toLowerCase().includes(search.toLowerCase())) ?? [];
  return <TeamShell title="Outstanding" back active="work" onRefresh={load}>
    <div className="grid gap-3"><TeamInput aria-label="Search outstanding" placeholder="Search customer" value={search} onChange={e => setSearch(e.target.value)} /><div className="grid grid-cols-2 gap-3"><TeamField label="As on"><TeamInput type="date" value={date} onChange={e => { if (e.target.value) setDate(e.target.value); }} /></TeamField><TeamField label="Firm"><TeamSelect value={firm} onChange={e => setFirm(e.target.value)}><option value="">All firms</option>{firms.map(row => <option key={String(row["id"])} value={String(row["id"])}>{String(row["short_name"] || row["legal_name"])}</option>)}</TeamSelect></TeamField></div></div>
    {error && <TeamError message={error} onRetry={() => void load()} />}
    {!rows && !error ? <TeamSkeleton /> : rows && <><p className="my-4 flex justify-between font-bold"><span>Total due</span>{money(filtered.reduce((sum, row) => sum + Number(row["total_due"] ?? 0), 0))}</p><ExportControls title="Outstanding" name={`outstanding-${date}`} rows={filtered} allowed={permissions.includes("finance:export")} scope="Filtered customers" /><div className="mt-4 grid gap-3 md:grid-cols-2">{filtered.map(row => <Link key={String(row["customer_id"])} to="/statements/$customerId" params={{ customerId: String(row["customer_id"]) }} className="team-card p-4"><strong className="block break-words">{String(row["customer_name"])}</strong><p className="mt-2 text-lg font-bold">{money(row["total_due"])}</p><dl className="mt-3 grid grid-cols-2 gap-2 text-xs">{([ ["0–30 days", "due_0_30"], ["31–60 days", "due_31_60"], ["61–90 days", "due_61_90"], ["90+ days", "due_90_plus"] ] as const).map(([label, key]) => <div key={key}><dt className="text-muted-foreground">{label}</dt><dd>{money(row[key])}</dd></div>)}</dl><p className="mt-3 text-xs text-muted-foreground">Oldest bill: {dateIN(String(row["oldest_bill_date"] ?? ""))}</p></Link>)}</div>{filtered.length === 0 && <TeamEmpty title="No outstanding found" />}</>}
  </TeamShell>;
}