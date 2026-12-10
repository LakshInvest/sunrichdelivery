import { visible, type Tabs } from "@/team/policy";

export function canModuleWrite(tabs: Tabs, permissions: string[], tab: string, permission: string) {
  return ["edit", "delete"].includes(tabs[tab] ?? "") && permissions.includes(permission);
}
export function canReadFinance(tabs: Tabs) { return visible(tabs, "finance") || visible(tabs, "bills"); }
export type OpenBill = { ref_id: string; kind: string; balance: number; ref_no?: string };
export function receiptAllocation(bills: OpenBill[], draft: Record<string, string>, amount: number) {
  const allocations: { invoice_id?: string; opening_id?: string; amount: number }[] = [];
  let total = 0;
  for (const [id, raw] of Object.entries(draft)) {
    if (!raw.trim()) continue;
    const value = Number(raw);
    const bill = bills.find((row) => row.ref_id === id);
    if (!bill || !Number.isFinite(value) || value < 0 || value > Number(bill.balance) + 0.001) return { valid: false, total, allocations };
    if (!value) continue;
    total += value;
    allocations.push(bill.kind === "opening" ? { opening_id: id, amount: value } : { invoice_id: id, amount: value });
  }
  return { valid: Number.isFinite(amount) && amount > 0 && total <= amount + 0.001, total, allocations };
}
export function customerPayload(form: Record<string, string>) {
  const mobile = form["mobile"]?.replace(/\D/g, "").replace(/^(?:0091|91)(?=\d{10}$)/, "") ?? "";
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new Error("Enter a valid 10-digit mobile number.");
  if (!form["contact_name"]?.trim() || !form["address_line1"]?.trim()) throw new Error("Contact name and address are required.");
  const gstin = form["gstin"]?.trim().toUpperCase() || null;
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) throw new Error("Enter a valid GSTIN.");
  return { contact_name: form["contact_name"].trim(), mobile: `+91${mobile}`, address_line1: form["address_line1"].trim(), ...Object.fromEntries(["business_name", "email", "address_line2", "landmark", "city", "state", "pincode"].map((key) => [key, form[key]?.trim() || null])), gstin };
}
export function csvText(rows: Record<string, unknown>[], columns = [...new Set(rows.flatMap((row) => Object.keys(row)))]) {
  const cell = (value: unknown) => {
    const text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  return [columns.map(cell).join(","), ...rows.map((row) => columns.map((key) => cell(row[key])).join(","))].join("\r\n");
}
export function downloadCsv(name: string, rows: Record<string, unknown>[], columns?: string[]) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csvText(rows, columns)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${name}.csv`; anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}