import { Link } from "@tanstack/react-router";
import { ChevronRight, MapPin, Phone, Store, UserRound } from "lucide-react";
import type { TeamOrder, StoreRow } from "@/team/data";
import { boxLabel, dateIN, itemLabel, money, statusLabel } from "@/team/format";
import { useTeamCopy } from "@/team/copy";

export function StatusPill({ status }: { status: string }) {
  const { lang } = useTeamCopy();
  const success = ["delivered", "closed", "approved", "verified"].includes(status);
  const danger = ["cancelled", "quote_rejected", "payment_rejected", "rejected", "quote_expired"].includes(status);
  const active = ["dispatched", "allotted", "ready_to_dispatch", "quote_sent"].includes(status);
  return <span className={`chip max-w-full truncate ${success ? "bg-success/15 text-success" : danger ? "bg-destructive/10 text-destructive" : active ? "bg-secondary/12 text-primary" : "bg-warning/15 text-warning-foreground"}`}>{statusLabel(status, lang)}</span>;
}

export function OrderCard({ order, detail = true }: { order: TeamOrder; detail?: boolean }) {
  const { copy, lang } = useTeamCopy();
  const packs = order.lines.reduce((sum, line) => sum + Number(line.qty), 0);
  const body = <><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><p className="truncate font-display text-base font-bold text-foreground">{order.business_name || order.customer_name || copy("customer")}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{order.order_no}{order.unit?.name ? ` · ${order.unit.name}` : ""}</p></div><StatusPill status={order.status} /></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-muted-foreground">{itemLabel(order.lines.length, lang)} · {boxLabel(packs, lang)}</span><strong className="text-primary">{order.status === "quote_requested" ? copy("ratePending") : money(order.grand_total)}</strong></div><div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>{order.delivery_date ? dateIN(order.delivery_date) : dateIN(order.created_at)}</span>{detail && <ChevronRight className="h-4 w-4" />}</div></>;
  return detail ? <Link to="/orders/$orderId" params={{ orderId: order.id }} className="team-card block p-4 transition active:scale-[0.99]">{body}</Link> : <article className="team-card p-4">{body}</article>;
}

export function StoreCard({ store, memberId }: { store: StoreRow; memberId?: string }) {
  const { copy } = useTeamCopy();
  return <Link to="/stores/$storeId" params={{ storeId: store.id }} search={memberId ? { member: memberId } : {}} className="team-card block p-4 transition active:scale-[0.99]"><div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary/10 text-secondary"><Store className="h-5 w-5" /></span><div className="min-w-0 flex-1"><p className="truncate font-display text-base font-bold">{store.business_name}</p><p className="mt-0.5 truncate text-sm text-muted-foreground">{[store.contact_name, store.city].filter(Boolean).join(" · ") || store.customer_code}</p></div><ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" /></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm"><span className={Number(store.outstanding) > 0 ? "font-bold text-destructive" : "text-muted-foreground"}>{copy("outstanding")}: {money(store.outstanding)}</span><span className="inline-flex items-center gap-1 text-muted-foreground"><Phone className="h-3.5 w-3.5" />{store.mobile || "—"}</span></div><p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{copy("lastOrder")}: {dateIN(store.last_order_at)}</p></Link>;
}

export function MetricCard({ label, value, danger = false }: { label: string; value: string | number; danger?: boolean }) {
  return <section className="team-card min-w-0 p-4"><p className="break-words text-xs font-semibold text-muted-foreground">{label}</p><p className={`mt-2 break-words font-display text-xl font-bold ${danger ? "text-destructive" : "text-primary"}`}>{value}</p></section>;
}

export function PersonCard({ name, subtitle, first }: { name: string; subtitle: string; first?: boolean }) {
  return <div className={`team-card flex items-center gap-3 p-4 ${first ? "border-secondary/40" : ""}`}><span className="grid h-11 w-11 place-items-center rounded-full bg-secondary/10 text-secondary"><UserRound className="h-5 w-5" /></span><div className="min-w-0"><p className="truncate font-bold">{name}</p><p className="mt-0.5 break-words text-sm text-muted-foreground">{subtitle}</p></div></div>;
}
