import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, ChevronRight, CloudUpload, LogOut, QrCode, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { LANGS, useLang } from "@/lib/l10n";
import { getDeviceId } from "@/lib/device";
import { registerPush } from "@/lib/native";
import { APP_VERSION } from "@/lib/sync-report-policy";
import { useTeamAuth } from "@/lib/team-auth";
import { ProfileName } from "@/components/team/profile-name";
import { ProfilePhoto } from "@/components/team/profile-photo";
import { formatStaffMobile } from "@/lib/role-home";
import { useTeamCopy } from "@/team/copy";
import { dateTimeIN } from "@/team/format";
import { AREA_LABELS } from "@/team/policy";
import { asRows, errorMessage, rpc } from "@/team/rpc";
import { TeamButton, TeamError, TeamField, TeamInput, TeamShell, TeamTextarea } from "@/team/shell";
import { useWorkspace } from "@/team/workspace";

type Device = { device_id: string; device_label: string | null; last_used_at: string | null; trusted_at: string | null };

export function MePage() {
  const { staff, signOut } = useTeamAuth();
  const { activeArea } = useWorkspace();
  const { copy, lang, } = useTeamCopy();
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [push, setPush] = useState(() => { try { return localStorage.getItem("sunrich.team.push") !== "off"; } catch { return true; } });
  const [problem, setProblem] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { setDevices(asRows<Device>(await rpc("my_devices"))); setError(null); } catch (cause) { setError(errorMessage(cause)); } }, []);
  useEffect(() => { void load(); }, [load]);
  const togglePush = async () => { const next = !push; setPush(next); try { localStorage.setItem("sunrich.team.push", next ? "on" : "off"); } catch { /* Device preference is best effort. */ } if (next) await registerPush(lang); else if (isNativePlatform()) { const { PushNotifications } = await import("@capacitor/push-notifications"); await PushNotifications.unregister().catch(() => undefined); } };
  const remove = async (id: string) => { try { await rpc("revoke_my_device", { p_device_id: id }); toast.success(copy("saved")); await load(); } catch (cause) { setError(errorMessage(cause)); } };
  const sendProblem = async () => { if (!subject.trim() || !message.trim()) return; setBusy(true); try { await rpc("raise_ticket", { p_category: "other", p_subject: subject.trim(), p_message: message.trim(), p_order_id: null, p_attachment_path: null, p_attachment_name: null }); toast.success(copy("saved")); setProblem(false); setSubject(""); setMessage(""); } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); } };
  return <TeamShell title={copy("me")} active="me" onRefresh={load}><section className="overflow-hidden rounded-3xl bg-card shadow-card"><div className="bg-primary p-5 text-primary-foreground"><div className="flex items-center gap-4"><ProfilePhoto name={staff?.fullName || "—"} /><div className="min-w-0 flex-1"><ProfileName name={staff?.fullName || "—"} /><p className="mt-1 text-sm opacity-80">{formatStaffMobile(staff?.mobile || "")}</p><p className="mt-1 text-sm font-semibold text-aqua">{activeArea ? AREA_LABELS[activeArea] : "—"}</p></div></div></div><div className="flex flex-wrap gap-2 p-4">{staff?.roles.map((role) => <span key={role} className="chip bg-secondary/10 text-primary">{role.charAt(0) + role.slice(1).toLowerCase()}</span>)}</div></section><section className="team-card mt-4 p-4"><h2 className="font-display text-base font-bold">{copy("language")}</h2><LanguageChoices /></section><section className="team-card mt-4 divide-y divide-border"><div className="flex min-h-16 items-center gap-3 p-4"><Bell className="h-5 w-5 text-secondary" /><div className="min-w-0 flex-1"><strong className="text-sm">{copy("notifications")}</strong><p className="text-xs text-muted-foreground">{copy("notificationsHint")}</p></div><button type="button" role="switch" aria-checked={push} aria-label={copy("notifications")} onClick={() => void togglePush()} className={`relative h-8 w-14 rounded-full ${push ? "bg-secondary" : "bg-muted"}`}><span className={`absolute top-1 h-6 w-6 rounded-full bg-card shadow transition ${push ? "left-7" : "left-1"}`} /></button></div><Link to="/my-qr" className="team-menu-row"><QrCode className="h-5 w-5 text-secondary" />{copy("myQr")}<ChevronRight className="ml-auto h-4 w-4" /></Link><Link to="/pending-sync" className="team-menu-row"><CloudUpload className="h-5 w-5 text-secondary" />{copy("pendingSync")}<ChevronRight className="ml-auto h-4 w-4" /></Link><button type="button" className="team-menu-row w-full" onClick={() => setProblem((value) => !value)}><Smartphone className="h-5 w-5 text-secondary" />{copy("reportProblem")}<ChevronRight className="ml-auto h-4 w-4" /></button></section>{problem && <section className="team-card mt-4 grid gap-3 p-4"><TeamField label={copy("problemSubject")}><TeamInput value={subject} onChange={(e) => setSubject(e.target.value)} /></TeamField><TeamField label={copy("problemMessage")}><TeamTextarea value={message} onChange={(e) => setMessage(e.target.value)} /></TeamField><TeamButton disabled={busy || !subject.trim() || !message.trim()} onClick={() => void sendProblem()}>{busy ? copy("loading") : copy("sendProblem")}</TeamButton></section>}{error && <div className="mt-4"><TeamError message={error} onRetry={() => void load()} /></div>}<section className="mt-5"><h2 className="mb-3 font-display text-lg font-bold">{copy("devices")}</h2><div className="team-card divide-y divide-border">{devices?.map((device) => <div key={device.device_id} className="flex items-center gap-3 p-4"><Smartphone className="h-5 w-5 shrink-0 text-secondary" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{device.device_label || copy("devices")}{device.device_id === getDeviceId() && <span className="ml-2 text-xs text-secondary">· {copy("you")}</span>}</p><p className="text-xs text-muted-foreground">{dateTimeIN(device.last_used_at)}</p></div>{device.device_id !== getDeviceId() && <button type="button" className="grid h-11 w-11 place-items-center text-destructive" aria-label={copy("removeSplit")} onClick={() => void remove(device.device_id)}><Trash2 className="h-4 w-4" /></button>}</div>)}</div></section><p className="mt-5 text-center text-sm text-muted-foreground">{copy("appName")} · {copy("appVersion", { n: APP_VERSION })}</p><TeamButton variant="danger" className="mt-4 w-full" onClick={() => void signOut()}><LogOut className="mr-2 inline h-4 w-4" />{copy("signOut")}</TeamButton></TeamShell>;
}

function LanguageChoices() {
  const { lang, setLang } = useLang();
  return <div className="mt-3 grid grid-cols-3 gap-2">{LANGS.map((item) => <button key={item.code} type="button" aria-pressed={lang === item.code} onClick={() => setLang(item.code)} className={`min-h-12 rounded-xl text-sm font-bold ${lang === item.code ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>{item.label}</button>)}</div>;
}
function isNativePlatform() { return typeof window !== "undefined" && Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()); }
