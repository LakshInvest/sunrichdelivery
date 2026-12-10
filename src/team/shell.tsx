import { useCallback, useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Bell, ChevronDown, ClipboardList, Home, RefreshCw, Search, ShoppingBag, Store, UserRound, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { useTeamAuth } from "@/lib/team-auth";
import { SyncBadge, usePhotoUploading } from "@/components/team/ui";
import { Button } from "@/components/ui/button";
import { useTeamCopy } from "@/team/copy";
import { AREA_LABELS, thirdTab, workPath, type WorkArea } from "@/team/policy";
import { useActiveUnit, useWorkspace } from "@/team/workspace";
import { globalSearch, fetchNotices, type SearchResult } from "@/team/data";
import { TeamModules } from "@/team/modules";
import { useLiveRefresh } from "@/lib/use-live-refresh";

export function useOnlineAction() {
  const { copy } = useTeamCopy();
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine !== false);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  return { online, requireOnline: () => { if (online) return true; toast.error(copy("onlineRequired")); return false; } };
}

export function TeamBottomNav({ active }: { active?: string }) {
  const { copy } = useTeamCopy();
  const { activeArea } = useWorkspace();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [unread, setUnread] = useState(0);
  const loadAlerts = useCallback(() => { void fetchNotices().then((rows) => setUnread(rows.filter((row) => !row.read_at).length)).catch(() => undefined); }, []);
  useLiveRefresh(loadAlerts, [{ table: "notification_log" }], "team-alert-badge", undefined, 30_000);
  const third = activeArea ? thirdTab(activeArea) : null;
  const items = [
    { key: "home", label: copy("home"), icon: Home, to: "/" },
    ...(activeArea ? [{ key: "work", label: copy("work"), icon: ClipboardList, to: workPath(activeArea) }] : []),
    ...(third ? [{ key: third, label: copy(third), icon: third === "stores" ? Store : ShoppingBag, to: `/${third}` }] : []),
    { key: "alerts", label: copy("alerts"), icon: Bell, to: "/alerts" },
    { key: "me", label: copy("me"), icon: UserRound, to: "/me" },
  ];
  return <nav className="bottom-nav team-bottom-nav" aria-label={copy("appName")} data-testid="team-bottom-nav"><div className="mx-auto flex w-full max-w-2xl">{items.map(({ key, label, icon: Icon, to }) => {
    const on = active ? active === key : key === "home" ? pathname === "/" : pathname.startsWith(to);
    return <Link key={key} to={to as never} aria-current={on ? "page" : undefined} className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] transition-colors ${on ? "font-bold text-secondary" : "font-medium text-muted-foreground"}`}>
      <span className={`relative flex h-8 w-12 items-center justify-center rounded-full ${on ? "bg-secondary/15" : ""}`}><Icon className="h-5 w-5" fill={on ? "currentColor" : "none"} fillOpacity={on ? 0.16 : 0} aria-hidden />{key === "alerts" && unread > 0 && <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unread > 99 ? "99+" : unread}</span>}</span><span className="max-w-full truncate whitespace-nowrap">{label}</span>
    </Link>;
  })}</div></nav>;
}

export function RoleSwitcher({ dashboard = false }: { dashboard?: boolean }) {
  const { copy } = useTeamCopy();
  const { areas, activeArea, setActiveArea } = useWorkspace();
  const navigate = useNavigate();
  if (!activeArea) return null;
  const name = copy(`area.${activeArea}`);
  const label = name === `area.${activeArea}` ? AREA_LABELS[activeArea] : name;
  return <label className="team-role-switch"><span className="font-display text-xl font-bold">{label}{dashboard ? " Dashboard" : ""}</span>{areas.length > 1 && <><ChevronDown className="h-5 w-5 shrink-0" aria-hidden /><select value={activeArea} onChange={(event) => { setActiveArea(event.target.value as WorkArea); void navigate({ to: "/" }); }} className="team-role-select" aria-label={copy("workingAs")}>{areas.map((area) => <option key={area} value={area}>{AREA_LABELS[area]}</option>)}</select></>}</label>;
}

export function TeamShell({ title, children, active = "home", onRefresh, back, footer, search }: { title: string; children: ReactNode; active?: string; onRefresh?: () => void | Promise<void>; back?: boolean; footer?: ReactNode; search?: boolean }) {
  const { staff } = useTeamAuth();
  const { copy } = useTeamCopy();
  const { error: workspaceError, refresh } = useWorkspace();
  const { label: scopeLabel } = useActiveUnit();
  const navigate = useNavigate();
  const { online } = useOnlineAction();
  const scroll = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const doRefresh = async () => { if (refreshing) return; setRefreshing(true); try { await (onRefresh ?? refresh)(); } finally { setRefreshing(false); setPull(0); } };
  const touchStart = (event: TouchEvent) => { if ((scroll.current?.scrollTop ?? 1) === 0) startY.current = event.touches[0]?.clientY ?? null; };
  const touchMove = (event: TouchEvent) => { const start = startY.current; const y = event.touches[0]?.clientY; if (start !== null && y !== undefined && y > start) setPull(Math.min(76, (y - start) * 0.45)); };
  const touchEnd = () => { startY.current = null; if (pull >= 52) void doRefresh(); else setPull(0); };
  return <main className="team-shell">
    <div className="team-scroll" ref={scroll} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={touchEnd}>
      <header className="team-header">
        <div className="flex min-h-12 items-center gap-2">
          {back && <button type="button" className="team-icon-button -ml-2" onClick={() => window.history.length > 1 ? window.history.back() : void navigate({ to: "/" })} aria-label={copy("back")}><ArrowLeft className="h-5 w-5" /></button>}
          <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[0.16em] text-aqua">{copy("appName")}</p>{back ? <h1 className="truncate font-display text-xl font-bold">{title}</h1> : <h1><RoleSwitcher dashboard={active === "home"} /></h1>}{!back && scopeLabel && <p className="mt-1 truncate text-xs opacity-80">{scopeLabel}</p>}{!back && active !== "home" && <p className="mt-1 text-sm opacity-90">{title}</p>}</div>
          <TeamModules />
          <SyncBadge />
          {onRefresh && <button type="button" className="team-icon-button hidden sm:grid" onClick={() => void doRefresh()} aria-label={copy("refresh")}><RefreshCw className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`} /></button>}
        </div>
      </header>
      {!online && <div className="team-offline" role="status"><WifiOff className="h-4 w-4 shrink-0" />{copy("offline")}</div>}
      {workspaceError && <div className="mx-4 mt-3"><TeamError message={workspaceError} onRetry={() => void refresh()} /></div>}
      {(pull > 0 || refreshing) && <div className="grid h-10 place-items-center text-xs font-semibold text-secondary"><RefreshCw className={`mr-2 inline h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />{refreshing ? copy("loading") : pull >= 52 ? copy("releaseRefresh") : copy("pullRefresh")}</div>}
      <div className="team-content">{search && <GlobalSearch />}{children}</div>
    </div>
    {footer && <footer className="team-footer">{footer}</footer>}
    <TeamBottomNav active={active} />
  </main>;
}

export function GlobalSearch() {
  const { copy } = useTeamCopy();
  const { activeArea } = useWorkspace();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<SearchResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (query.trim().length < 2) { setRows([]); setError(null); return; }
    let alive = true;
    setBusy(true);
    const timer = window.setTimeout(() => { void globalSearch(query, activeArea === "SALESMAN" || activeArea === "ASM").then((data) => { if (alive) { setRows(data); setError(null); } }).catch((cause: unknown) => { if (alive) setError(cause instanceof Error ? cause.message : String(cause)); }).finally(() => { if (alive) setBusy(false); }); }, 300);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [query, activeArea]);
  return <section className="relative mb-4" aria-label={copy("searchButton")}><label className="team-search"><Search className="h-5 w-5 shrink-0 text-secondary" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy("search")} className="min-w-0 flex-1 bg-transparent text-base outline-none" /></label>{busy && <TeamSkeleton rows={1} />}{error && <p className="mt-2 text-sm text-destructive">{error}</p>}{!busy && query.trim().length >= 2 && <div className="team-search-results">{rows.length ? rows.map((row) => <Link key={`${row.kind}-${row.id}`} to={row.kind === "order" ? "/orders/$orderId" : "/stores/$storeId"} params={(row.kind === "order" ? { orderId: row.id } : { storeId: row.id }) as never} onClick={() => setQuery("")} className="flex min-h-12 items-center gap-3 border-b border-border px-4 last:border-0"><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{row.title}</strong><span className="block truncate text-xs text-muted-foreground">{row.subtitle}</span></span><span className="chip bg-secondary/10 text-primary">{copy(row.kind === "order" ? "orders" : "stores")}</span></Link>) : <p className="p-4 text-center text-sm text-muted-foreground">{copy("noResults")}</p>}</div>}</section>;
}

export function TeamSkeleton({ rows = 3 }: { rows?: number }) {
  return <div className="grid gap-3" role="status" aria-label="Loading">{Array.from({ length: rows }, (_, index) => <div key={index} className="team-card animate-pulse p-4"><div className="h-4 w-2/3 rounded bg-muted" /><div className="mt-3 h-3 w-full rounded bg-muted" /><div className="mt-2 h-3 w-1/2 rounded bg-muted" /></div>)}</div>;
}

export function TeamError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { copy } = useTeamCopy();
  return <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4" role="alert"><p className="break-words text-sm font-medium text-destructive">{message}</p>{onRetry && <button type="button" onClick={onRetry} className="mt-3 min-h-11 rounded-xl border border-destructive/30 px-4 text-sm font-semibold text-destructive">{copy("retry")}</button>}</div>;
}

export function TeamEmpty({ title, body }: { title: string; body?: string }) {
  const { copy } = useTeamCopy();
  return <div className="flex flex-col items-center px-6 py-12 text-center"><span className="grid h-16 w-16 place-items-center rounded-full bg-secondary/10"><ClipboardList className="h-8 w-8 text-secondary" /></span><p className="mt-4 font-display text-lg font-bold">{title || copy("emptyQueue")}</p>{body && <p className="mt-1 max-w-72 text-sm text-muted-foreground">{body}</p>}</div>;
}

export function TeamButton({ children, onClick, disabled, variant = "primary", type = "button", className = "" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "secondary" | "outline" | "danger" | "ghost"; type?: "button" | "submit"; className?: string }) {
  const styles = { primary: "bg-primary text-primary-foreground shadow-soft", secondary: "bg-secondary/12 text-primary", outline: "border border-border bg-card text-foreground", danger: "bg-destructive text-destructive-foreground", ghost: "text-primary" };
  const uploading = usePhotoUploading();
  const waiting = uploading && (variant === "primary" || variant === "danger");
  return <Button type={type} onClick={onClick} disabled={disabled || waiting} className={`min-h-12 whitespace-normal rounded-xl px-4 text-sm font-bold ${styles[variant]} ${className}`}>{children}</Button>;
}

export function TeamField({ label, children, optional }: { label: string; children: ReactNode; optional?: boolean }) {
  const { copy } = useTeamCopy();
  return <label className="grid gap-1.5 text-sm font-semibold text-foreground"><span>{label}{optional && <span className="ml-1 font-normal text-muted-foreground">({copy("optional")})</span>}</span>{children}</label>;
}

export function TeamInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`min-h-12 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 ${props.className ?? ""}`} />;
}

export function TeamTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`min-h-24 w-full rounded-xl border border-input bg-card p-3 text-base text-foreground outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 ${props.className ?? ""}`} />;
}

export function TeamSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`min-h-12 w-full rounded-xl border border-input bg-card px-3 text-base text-foreground outline-none focus:border-secondary ${props.className ?? ""}`} />;
}

export function TeamChips({ items, value, onChange }: { items: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return <div className="flex gap-2 overflow-x-auto pb-1" role="group">{items.map((item) => <button key={item.value} type="button" aria-pressed={value === item.value} onClick={() => onChange(item.value)} className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold ${value === item.value ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground"}`}>{item.label}</button>)}</div>;
}

export function TeamNoticeToast(message: string) { toast.success(message); }
