// Prompt-46 Task 3: pure rules for "Move payment to other bills".
// A bill's room for this payment = its open balance + what this payment already covers on it
// (the open-bill list already counts this payment as paid).

export interface MoveBill {
  ref_id: string;
  ref_no: string;
  kind: string; // "invoice" | "opening"
  bill_date: string;
  balance: number; // open balance excluding nothing (as returned by customer_open_bills)
  current: number; // amount of THIS payment on the bill now
}

export const r2 = (n: number) => Math.round(n * 100) / 100;

export function roomOf(b: MoveBill): number {
  return r2(Math.max(0, b.balance) + Math.max(0, b.current));
}

/** Merge open bills with the payment's current allocations into one list (oldest first). */
export function buildMoveBills(
  open: { ref_id: string; ref_no: string; kind: string; bill_date: string; balance: number }[],
  current: { ref_id: string; ref_no: string; kind: string; bill_date: string; amount: number }[],
): MoveBill[] {
  const m = new Map<string, MoveBill>();
  for (const b of open) m.set(b.ref_id, { ...b, balance: Number(b.balance), current: 0 });
  for (const c of current) {
    const ex = m.get(c.ref_id);
    if (ex) ex.current = r2(ex.current + Number(c.amount));
    else m.set(c.ref_id, { ref_id: c.ref_id, ref_no: c.ref_no, kind: c.kind, bill_date: c.bill_date, balance: 0, current: Number(c.amount) });
  }
  return [...m.values()].sort((a, b) => a.bill_date.localeCompare(b.bill_date) || a.ref_no.localeCompare(b.ref_no));
}

/** Fill the oldest bills first with the payment amount. */
export function oldestFirst(bills: MoveBill[], amount: number): Record<string, number> {
  let left = r2(amount);
  const out: Record<string, number> = {};
  for (const b of [...bills].sort((a, c) => a.bill_date.localeCompare(c.bill_date))) {
    if (left <= 0) break;
    const put = r2(Math.min(left, roomOf(b)));
    if (put > 0) { out[b.ref_id] = put; left = r2(left - put); }
  }
  return out;
}

export function totalOf(values: Record<string, number | string>): number {
  return r2(Object.values(values).reduce<number>((s, v) => s + (Number(v) || 0), 0));
}

export type MoveError = "overAmount" | "overBill" | "negative" | "reason" | null;

export function validateMove(bills: MoveBill[], values: Record<string, number | string>, amount: number, reason: string): MoveError {
  for (const b of bills) {
    const v = Number(values[b.ref_id] ?? 0) || 0;
    if (v < 0) return "negative";
    if (v > roomOf(b) + 0.005) return "overBill";
  }
  if (totalOf(values) > r2(amount) + 0.005) return "overAmount";
  if (!reason.trim()) return "reason";
  return null;
}

/** Shape for reallocate_receipt.p_allocations. */
export function toAllocations(bills: MoveBill[], values: Record<string, number | string>) {
  return bills
    .map((b) => ({ b, v: r2(Number(values[b.ref_id] ?? 0) || 0) }))
    .filter((x) => x.v > 0)
    .map(({ b, v }) => (b.kind === "opening" ? { opening_id: b.ref_id, amount: v } : { invoice_id: b.ref_id, amount: v }));
}

export const PROOF_MAX_BYTES = 5 * 1024 * 1024;
export function proofProblem(file: { type: string; size: number }): "type" | "size" | null {
  if (!(file.type.startsWith("image/") || file.type === "application/pdf")) return "type";
  if (file.size > PROOF_MAX_BYTES) return "size";
  return null;
}

/** receipts/<firm>/<yyyy-mm>/<uuid>.<ext> */
export function proofPath(firmId: string, date: string, uuid: string, fileName: string): string {
  const ext = fileName.includes(".") ? (fileName.split(".").pop() ?? "jpg").toLowerCase() : "jpg";
  return `receipts/${firmId}/${date.slice(0, 7)}/${uuid}.${ext}`;
}
