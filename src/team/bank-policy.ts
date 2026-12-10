// Prompt-134: Reconciliation, bank statement parsing and date chips (pure rules, tested).
import { istToday } from "@/lib/ist";

export type RecoStatus = "pending" | "matched" | "issue";
export interface RecoRow { receipt_id: string; receipt_no: string; receipt_date: string; firm_id: string; firm_name: string; customer_id: string | null; customer_name: string | null; customer_mobile: string | null; mode: string; amount: number; reference: string | null; source: string | null; created_by: string | null; created_at: string; bank_account_id: string | null; bank_name: string | null; account_last4: string | null; reco_status: RecoStatus; reco_note: string | null; reco_by: string | null; reco_at: string | null; bank_line_id: string | null; proof_id: string | null; screenshot_path: string | null; reviewed_by: string | null }
export interface RecoSummary { count: number; total: number; matched: number; issue: number; pending: number; count_matched: number; count_issue: number; count_pending: number; bank_credit_total: number; difference: number }
export interface RecoList { rows: RecoRow[]; summary: RecoSummary }
export interface BankReceipt { id: string; receipt_no: string; receipt_date: string; amount: number; reference: string | null; mode: string; customer_name: string | null }
export interface BankLine { id: string; txn_date: string; value_date: string | null; narration: string | null; ref_no: string | null; credit: number | null; debit: number | null; balance: number | null; status: "suggested" | "unmatched" | "matched" | "ignored"; note: string | null; matched_at: string | null; matched_by: string | null; receipt: BankReceipt | null; suggested: BankReceipt | null }
export interface BankRow { txn_date: string; value_date: string | null; narration: string | null; ref_no: string | null; credit: number | null; debit: number | null; balance: number | null }
export type MapField = "txn_date" | "value_date" | "narration" | "ref_no" | "credit" | "debit" | "balance" | "amount" | "drcr";
export interface BankMapping { header_row: number; mode: "split" | "amount_drcr"; txn_date?: string; value_date?: string; narration?: string; ref_no?: string; credit?: string; debit?: string; balance?: string; amount?: string; drcr?: string }

export const MONEY = (v: number | null | undefined) => `₹${Number(v ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export type RangeChip = "today" | "yesterday" | "thisWeek" | "lastWeek" | "thisMonth" | "custom";
export const RANGE_CHIPS: RangeChip[] = ["today", "yesterday", "thisWeek", "lastWeek", "thisMonth", "custom"];
function shift(ymd: string, days: number) { const d = new Date(`${ymd}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
export function addDays(ymd: string, days: number) { return shift(ymd, days); }
/** IST-based ranges; weeks start Monday. */
export function chipRange(chip: Exclude<RangeChip, "custom">, today = istToday()): { from: string; to: string } {
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  switch (chip) {
    case "today": return { from: today, to: today };
    case "yesterday": { const y = shift(today, -1); return { from: y, to: y }; }
    case "thisWeek": return { from: shift(today, -dow), to: today };
    case "lastWeek": return { from: shift(today, -dow - 7), to: shift(today, -dow - 1) };
    case "thisMonth": return { from: `${today.slice(0, 8)}01`, to: today };
  }
}

const KEYWORDS: Record<Exclude<MapField, "amount" | "drcr">, string[]> = {
  value_date: ["value date", "value dt"],
  txn_date: ["txn date", "transaction date", "tran date", "posting date", "date"],
  narration: ["narration", "description", "particulars", "remarks", "details"],
  ref_no: ["chq/ref", "ref no", "reference", "utr", "cheque", "chq", "ref"],
  credit: ["credit amount", "cr amount", "deposits", "deposit", "credit"],
  debit: ["debit", "withdrawals", "withdrawal", "dr amount"],
  balance: ["closing balance", "balance"],
};
const norm = (v: unknown) => String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
const isDateHeader = (h: string) => KEYWORDS.txn_date.some(k => h.includes(k));
const isAmountHeader = (h: string) => [...KEYWORDS.credit, "amount"].some(k => h.includes(k));

/** First row in the top 40 with a date-type and a credit/amount-type header. */
export function findHeaderRow(rows: unknown[][]): number {
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const cells = (rows[i] ?? []).map(norm);
    if (cells.some(isDateHeader) && cells.some(isAmountHeader)) return i;
  }
  return -1;
}

export function autoMapping(headers: string[], headerRow: number): BankMapping {
  const used = new Set<string>();
  const pick = (keys: string[], skip: (h: string) => boolean = () => false) => {
    for (const k of keys) { const h = headers.find(x => !used.has(x) && !skip(norm(x)) && norm(x).includes(k)); if (h) { used.add(h); return h; } }
    return undefined;
  };
  const m: BankMapping = { header_row: headerRow, mode: "split" };
  // value date first, so "Value Date" is not taken as the transaction date.
  const value = pick(KEYWORDS.value_date); if (value) m.value_date = value;
  const txn = pick(KEYWORDS.txn_date); if (txn) m.txn_date = txn;
  const narr = pick(KEYWORDS.narration); if (narr) m.narration = narr;
  const credit = pick(KEYWORDS.credit); if (credit) m.credit = credit;
  const debit = pick(KEYWORDS.debit); if (debit) m.debit = debit;
  const bal = pick(KEYWORDS.balance); if (bal) m.balance = bal;
  const ref = pick(KEYWORDS.ref_no); if (ref) m.ref_no = ref;
  if (!m.credit && !m.debit) {
    const amount = pick(["amount"]); const drcr = pick(["dr/cr", "cr/dr", "dr / cr", "type", "drcr"]);
    if (amount) { m.mode = "amount_drcr"; m.amount = amount; if (drcr) m.drcr = drcr; }
  }
  return m;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n: number) => String(n).padStart(2, "0");
function valid(y: number, m: number, d: number) { if (y < 100) y += 2000; const dt = new Date(Date.UTC(y, m - 1, d)); return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null; }
/** dd/mm/yyyy, dd-mm-yy, dd-MMM-yyyy, dd MMM yy, yyyy-mm-dd, Excel serial or Date → YYYY-MM-DD. */
export function parseBankDate(v: unknown): string | null {
  if (v == null || v === "") return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  if (typeof v === "number") { if (v < 20000 || v > 80000) return null; const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000); return d.toISOString().slice(0, 10); }
  const s = String(v).trim().split(/\s+\d{1,2}:\d{2}/)[0]?.trim() ?? "";
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (m) return valid(Number(m[1]), Number(m[2]), Number(m[3]));
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/); if (m) return valid(Number(m[3]), Number(m[2]), Number(m[1]));
  m = s.match(/^(\d{1,2})[\s/-]([A-Za-z]{3})[A-Za-z]*[\s/,-]+(\d{2}|\d{4})$/); if (m) { const mo = MONTHS.indexOf((m[2] ?? "").toLowerCase()); return mo < 0 ? null : valid(Number(m[3]), mo + 1, Number(m[1])); }
  return null;
}
/** "1,23,456.00 Cr" / "₹500" → number; blank → null. */
export function parseAmount(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).replace(/[₹,\s]/g, "").replace(/(cr|dr)\.?$/i, "").replace(/^(inr|rs\.?)/i, "");
  if (!s || s === "-") return null;
  const n = Number(s.replace(/^\((.*)\)$/, "-$1"));
  return Number.isFinite(n) ? n : null;
}
const text = (v: unknown) => { const s = String(v ?? "").trim(); return s ? s : null; };

/** Rows after the header → normalised bank rows; rows without a valid date are skipped. */
export function normaliseRows(rows: unknown[][], m: BankMapping): BankRow[] {
  const headers = (rows[m.header_row] ?? []).map(h => String(h ?? "").trim());
  const col = (name?: string) => (name ? headers.indexOf(name) : -1);
  const at = (r: unknown[], name?: string) => { const i = col(name); return i < 0 ? null : r[i]; };
  const out: BankRow[] = [];
  for (const r of rows.slice(m.header_row + 1)) {
    const txn = parseBankDate(at(r, m.txn_date)); if (!txn) continue;
    let credit: number | null, debit: number | null;
    if (m.mode === "amount_drcr") {
      const amt = parseAmount(at(r, m.amount)); const raw = String(at(r, m.amount) ?? ""); const flag = norm(at(r, m.drcr)) || norm(raw.match(/(cr|dr)\.?$/i)?.[1]);
      const isCredit = flag.startsWith("c"); credit = isCredit ? amt : null; debit = isCredit ? null : amt;
    } else { credit = parseAmount(at(r, m.credit)); debit = parseAmount(at(r, m.debit)); }
    if (credit === 0) credit = null; if (debit === 0) debit = null;
    if (credit == null && debit == null) continue;
    out.push({ txn_date: txn, value_date: parseBankDate(at(r, m.value_date)), narration: text(at(r, m.narration)), ref_no: text(at(r, m.ref_no)), credit, debit, balance: parseAmount(at(r, m.balance)) });
  }
  return out;
}

/** Pending receipts within ±7 days of the bank line, closest amount first. */
export function matchCandidates(rows: RecoRow[], line: Pick<BankLine, "txn_date" | "credit">): RecoRow[] {
  const from = shift(line.txn_date, -7), to = shift(line.txn_date, 7), amt = Number(line.credit ?? 0);
  return rows.filter(r => r.reco_status === "pending" && r.receipt_date >= from && r.receipt_date <= to)
    .sort((a, b) => Math.abs(Number(a.amount) - amt) - Math.abs(Number(b.amount) - amt));
}
