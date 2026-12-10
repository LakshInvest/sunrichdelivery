import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { asRows, errorMessage, table } from "@/team/rpc";
import { useTeamAuth } from "@/lib/team-auth";
import { useWorkspace } from "@/team/workspace";
import { canReadTransporters, canWriteTransporters, transporterPayload, type TransporterDraft } from "@/team/transporter-policy";
import { TeamButton, TeamEmpty, TeamError, TeamField, TeamInput, TeamShell, TeamSkeleton, useOnlineAction } from "@/team/shell";

export function TransportersPage() {
  const { tabs, permissions } = useWorkspace();
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const canRead = canReadTransporters(tabs);
  const load = useCallback(async () => { if (!canRead) return; try {
    const all: Record<string, unknown>[] = [];
    for (let offset = 0; ; offset += 500) {
      const result = await table("transporters").select("*").order("name").order("id").range(offset, offset + 499);
      if (result.error) throw result.error;
      const page = asRows(result.data); all.push(...page); if (page.length < 500) break;
    }
    setRows(all); setError(null);
  } catch (cause) { setError(errorMessage(cause)); } }, [canRead]);
  useEffect(() => { void load(); }, [load]);
  const allowed = canWriteTransporters(tabs, permissions);
  const filtered = rows?.filter(row => ["name", "transporter_id", "contact_name", "mobile", "city"].some(key => String(row[key] ?? "").toLowerCase().includes(search.toLowerCase())));
  return <TeamShell title="Transporters" back active="work" onRefresh={load}>
    {allowed && <Link to="/transporters/new" className="mb-4 flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground">Add transporter</Link>}
    <TeamInput aria-label="Search transporters" placeholder="Search transporters" value={search} onChange={e => setSearch(e.target.value)} />
    {error && <TeamError message={error} onRetry={() => void load()} />}
    {!rows && !error ? <TeamSkeleton /> : <div className="mt-4 grid gap-3 md:grid-cols-2">{filtered?.map(row => <article key={String(row["id"])} className="team-card p-4"><strong>{String(row["name"])}</strong><p className="mt-2 text-sm text-muted-foreground">{[row["contact_name"], row["mobile"], row["city"]].filter(Boolean).join(" · ")}</p><p className="mt-2 text-xs">{String(row["transporter_id"] || "—")} · {row["is_active"] ? "Active" : "Inactive"}</p>{allowed && <Link to="/transporters/$transporterId" params={{ transporterId: String(row["id"]) }} className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary">Edit transporter</Link>}</article>)}</div>}
    {filtered?.length === 0 && <TeamEmpty title="No transporters found" />}
  </TeamShell>;
}
export function TransporterPage({ transporterId }: { transporterId?: string }) {
  const { tabs, permissions } = useWorkspace();
  const { staff } = useTeamAuth();
  const { online, requireOnline } = useOnlineAction();
  const navigate = useNavigate();
  const [form, setForm] = useState<TransporterDraft>({ name: "", transporter_id: "", contact_name: "", mobile: "", city: "", is_active: true });
  const [companyId, setCompanyId] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try {
    if (!staff || !canReadTransporters(tabs)) return;
    const profile = await table("user_profiles").select("company_id").eq("id", staff.id).single();
    if (profile.error) throw profile.error;
    const company = String(profile.data.company_id ?? ""); if (!company) throw new Error("Company unavailable."); setCompanyId(company);
    if (transporterId) { const result = await table("transporters").select("*").eq("id", transporterId).single(); if (result.error) throw result.error; const row = result.data; setForm({ name: String(row.name ?? ""), transporter_id: String(row.transporter_id ?? ""), contact_name: String(row.contact_name ?? ""), mobile: String(row.mobile ?? ""), city: String(row.city ?? ""), is_active: Boolean(row.is_active) }); }
    setReady(true); setError(null);
  } catch (cause) { setError(errorMessage(cause)); } }, [transporterId, staff?.id, tabs]);
  useEffect(() => { void load(); }, [load]);
  const allowed = canWriteTransporters(tabs, permissions);
  const save = async () => { if (!allowed || busy || !ready || !requireOnline() || !window.confirm("Save this transporter?")) return; setBusy(true); setError(null); try {
    const payload = transporterPayload(form, companyId);
    const result = transporterId ? await table("transporters").update(payload).eq("id", transporterId).select("id").single() : await table("transporters").insert(payload).select("id").single();
    if (result.error) throw result.error; toast.success("Transporter saved"); await navigate({ to: "/transporters" });
  } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <TeamShell title={transporterId ? "Edit transporter" : "Add transporter"} back active="work" footer={allowed && ready ? <TeamButton className="w-full" disabled={busy || !online || !form.name.trim()} onClick={() => void save()}>Save transporter</TeamButton> : undefined}>
    {error && <TeamError message={error} onRetry={() => void load()} />}{!allowed ? <TeamEmpty title="No permission to edit transporters" /> : !ready ? !error && <TeamSkeleton /> : <div className="grid gap-4">{([ ["name", "Name"], ["transporter_id", "Transporter ID / GSTIN"], ["contact_name", "Contact person"], ["mobile", "Mobile"], ["city", "City"] ] as const).map(([key, label]) => <TeamField key={key} label={label} optional={key !== "name"}><TeamInput value={form[key]} maxLength={key === "transporter_id" ? 15 : undefined} onChange={e => setForm(old => ({ ...old, [key]: key === "transporter_id" ? e.target.value.toUpperCase() : e.target.value }))} /></TeamField>)}<label className="flex min-h-12 items-center justify-between">Active<Switch checked={form.is_active} onCheckedChange={is_active => setForm(old => ({ ...old, is_active }))} /></label></div>}
  </TeamShell>;
}