import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import { useTeamCopy } from "@/team/copy";
import { fetchNotices, type TeamNotice } from "@/team/data";
import { dateTimeIN } from "@/team/format";
import { errorMessage, rpc } from "@/team/rpc";
import { TeamButton, TeamEmpty, TeamError, TeamShell, TeamSkeleton } from "@/team/shell";

export function AlertsPage() {
  const { copy } = useTeamCopy();
  const navigate = useNavigate();
  const [rows, setRows] = useState<TeamNotice[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setRows(await fetchNotices()); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, []);
  useEffect(() => { void load(); }, [load]);
  useLiveRefresh(load, [{ table: "notification_log" }], "team-alerts", undefined, 30_000);
  const mark = async (ids: number[] | null) => { try { await rpc("my_notifications_read", { p_ids: ids }); await load(); } catch (cause) { toast.error(errorMessage(cause)); } };
  const open = async (row: TeamNotice) => { if (!row.read_at && typeof row.id === "number") await mark([row.id]); const id = row.order_id || row.ref_id; if (id) await navigate({ to: "/orders/$orderId", params: { orderId: id } }); };
  return <TeamShell title={copy("alerts")} active="alerts" onRefresh={load}>{rows?.some((row) => !row.read_at) && <TeamButton variant="outline" className="mb-4" onClick={() => void mark(null)}><CheckCheck className="mr-2 inline h-4 w-4" />{copy("markAllRead")}</TeamButton>}{error && <TeamError message={error} onRetry={() => void load()} />}{rows === null && !error ? <TeamSkeleton rows={5} /> : <div className="grid gap-3">{rows?.map((row) => <button key={String(row.id)} type="button" onClick={() => void open(row)} className={`team-card flex items-start gap-3 p-4 text-left ${!row.read_at ? "border-secondary/40" : ""}`}><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${!row.read_at ? "bg-secondary/15 text-secondary" : "bg-muted text-muted-foreground"}`}><Bell className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block break-words text-sm">{row.title || row.event_key || copy("alerts")}</strong>{row.body && <span className="mt-1 block break-words text-sm text-muted-foreground">{row.body}</span>}<time className="mt-2 block text-xs text-muted-foreground">{dateTimeIN(row.created_at)}</time></span>{!row.read_at && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-secondary" />}</button>)}</div>}{rows?.length === 0 && <TeamEmpty title={copy("noAlerts")} />}</TeamShell>;
}
