import { istToday } from "@/lib/ist";
import { teamCopy } from "@/team/copy";
import type { Lang } from "@/lib/l10n";

const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function money(value: unknown): string {
  const n = Number(value ?? 0);
  return `₹ ${number.format(Number.isFinite(n) ? n : 0)}`;
}

export function quantity(value: unknown): string {
  const n = Number(value ?? 0);
  return number.format(Number.isFinite(n) ? n : 0);
}

export function dateIN(value: string | null | undefined): string {
  if (!value) return "—";
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(new Date(value.length === 10 ? `${value}T12:00:00+05:30` : value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}-${get("month")}-${get("year")}`;
}

export function timeIN(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(value));
}

export function dateTimeIN(value: string | null | undefined): string {
  return value ? `${dateIN(value)} · ${timeIN(value)}` : "—";
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + days));
  return dt.toISOString().slice(0, 10);
}

export function monthRange(kind: "thisMonth" | "lastMonth", today = istToday()): { from: string; to: string } {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1;
  const offset = kind === "lastMonth" ? -1 : 0;
  const from = new Date(Date.UTC(y, m + offset, 1));
  const to = kind === "thisMonth" ? new Date(`${today}T12:00:00Z`) : new Date(Date.UTC(y, m, 0));
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function threeMonthsAgo(today = istToday()): string {
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 4, d ?? 1)).toISOString().slice(0, 10);
}

export function boxLabel(qty: number, lang: Lang): string {
  return `${quantity(qty)} ${teamCopy(lang, qty === 1 ? "box" : "boxes")}`;
}

export function itemLabel(qty: number, lang: Lang): string {
  return `${quantity(qty)} ${teamCopy(lang, qty === 1 ? "item" : "items")}`;
}

export function packLine(pack: string | null | undefined, units: number | null | undefined, volumeMl: number | null | undefined): string {
  if (units && volumeMl) return `Pack of ${units} × ${volumeMl} ml`;
  return pack ? pack.replace(/(\d)\s*[·•]\s*(?=\d)/g, "$1 × ") : "—";
}

export function localized(value: string | null | undefined, hi: string | null | undefined, mr: string | null | undefined, lang: Lang): string {
  return (lang === "hi" ? hi : lang === "mr" ? mr : null) || value || "";
}

export const STATUS_KEYS: Record<string, string> = {
  quote_requested: "Rate requested",
  quote_sent: "Rate sent",
  quote_accepted: "Approved",
  quote_rejected: "Rejected",
  quote_expired: "Expired",
  payment_submitted: "Payment submitted",
  payment_rejected: "Payment rejected",
  approved: "Approved",
  allotted: "Allotted",
  ready_to_dispatch: "Ready to dispatch",
  dispatched: "Dispatched",
  delivered: "Delivered",
  closed: "Closed",
  cancelled: "Cancelled",
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
};

const STATUS_HI: Record<string, string> = { quote_requested: "दर माँगी", quote_sent: "दर भेजी", quote_accepted: "स्वीकृत", quote_rejected: "अस्वीकृत", quote_expired: "समय समाप्त", payment_submitted: "भुगतान भेजा", payment_rejected: "भुगतान अस्वीकृत", approved: "स्वीकृत", allotted: "आवंटित", ready_to_dispatch: "भेजने तैयार", dispatched: "रवाना", delivered: "डिलीवर हुआ", closed: "बंद", cancelled: "रद्द", pending: "बाकी", verified: "सत्यापित", rejected: "अस्वीकृत" };
const STATUS_MR: Record<string, string> = { quote_requested: "दर मागितला", quote_sent: "दर पाठवला", quote_accepted: "मंजूर", quote_rejected: "नाकारले", quote_expired: "कालबाह्य", payment_submitted: "पेमेंट पाठवले", payment_rejected: "पेमेंट नाकारले", approved: "मंजूर", allotted: "वाटप झाले", ready_to_dispatch: "पाठवण्यास तयार", dispatched: "रवाना", delivered: "डिलिव्हर झाले", closed: "बंद", cancelled: "रद्द", pending: "बाकी", verified: "पडताळले", rejected: "नाकारले" };

export function statusLabel(status: string, lang: Lang = "en"): string {
  return (lang === "hi" ? STATUS_HI[status] : lang === "mr" ? STATUS_MR[status] : STATUS_KEYS[status]) ?? status.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
}
