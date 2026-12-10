const esc = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
export interface LedgerSettings {
  sales: { rate: number; ledger: string }[];
  cgst: string; sgst: string; igst: string; roundOff: string; cash: string; bank: string;
}

export const DEFAULT_LEDGERS: LedgerSettings = {
  sales: [{ rate: 5, ledger: "Sales 5%" }, { rate: 12, ledger: "Sales 12%" }, { rate: 18, ledger: "Sales 18%" }, { rate: 40, ledger: "Sales 40%" }],
  cgst: "CGST", sgst: "SGST", igst: "IGST", roundOff: "Round off", cash: "Cash", bank: "Bank",
};

interface SalesRow {
  invoice_no: string; date: string; party: string; party_gstin: string | null; place_of_supply: string | null;
  taxable: number; cgst: number; sgst: number; igst: number; round_off: number; total: number;
  lines: { item: string; hsn: string | null; qty: number; rate: number; taxable: number; gst_rate: number }[];
}
interface ReceiptRow {
  receipt_no: string; date: string; party: string; mode: string; amount: number; reference: string | null;
  bills: { invoice_no: string; amount: number }[] | null;
}
interface NoteRow {
  note_no: string; type: string; date: string; invoice_no: string | null; taxable: number; tax: number; total: number; reason: string;
}
export interface TallyData { firm: Record<string, string | null>; sales: SalesRow[]; receipts: ReceiptRow[]; notes: NoteRow[] }

export function tallyXml(data: TallyData, ledgers: LedgerSettings) {
  function salesLedgerFor(rate: number): string {
    return ledgers.sales.find((s) => s.rate === rate)?.ledger ?? `Sales ${rate}%`;
  }

  function buildXml(): string {
    if (!data) return "";
    const firm = data.firm;
    const entries: string[] = [];

    for (const s of data.sales) {
      const led: string[] = [];
      // Party ledger: debit side for sales.
      led.push(ledgerXml(s.party, true, s.total));
      // Sales ledgers grouped by GST rate (credit side).
      const byRate = new Map<number, number>();
      for (const l of s.lines) byRate.set(l.gst_rate, (byRate.get(l.gst_rate) ?? 0) + l.taxable);
      for (const [rate, taxable] of byRate) led.push(ledgerXml(salesLedgerFor(rate), false, taxable));
      // Tax ledgers (credit side).
      if (s.cgst) led.push(ledgerXml(ledgers.cgst, false, s.cgst));
      if (s.sgst) led.push(ledgerXml(ledgers.sgst, false, s.sgst));
      if (s.igst) led.push(ledgerXml(ledgers.igst, false, s.igst));
      if (s.round_off) led.push(ledgerXml(ledgers.roundOff, false, Math.abs(s.round_off)));
      entries.push(`
  <TALLYMESSAGE xmlns:UDF="TallyUDF">
   <VOUCHER VCHTYPE="Sales" ACTION="Create" OBJVIEW="Accounting Voucher View">
    <DATE>${esc(s.date)}</DATE>
    <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
    <VOUCHERNUMBER>${esc(s.invoice_no)}</VOUCHERNUMBER>
    <PARTYLEDGERNAME>${esc(s.party)}</PARTYLEDGERNAME>
    <PERSISTEDVIEW>Accounting Voucher View</PERSISTEDVIEW>${led.join("")}
   </VOUCHER>
  </TALLYMESSAGE>`);
    }

    for (const r of data.receipts) {
      const toLedger = r.mode === "cash" ? ledgers.cash : ledgers.bank;
      // Party ledger is the credit side of a receipt; cash/bank is the debit side.
      const bills = (r.bills ?? []).map((b) => `
     <BILLALLOCATIONS.LIST>
      <NAME>${esc(b.invoice_no)}</NAME>
      <AMOUNT>-${b.amount.toFixed(2)}</AMOUNT>
     </BILLALLOCATIONS.LIST>`).join("");
      const led: string[] = [ledgerXml(r.party, false, r.amount, bills), ledgerXml(toLedger, true, r.amount)];
      entries.push(`
  <TALLYMESSAGE xmlns:UDF="TallyUDF">
   <VOUCHER VCHTYPE="Receipt" ACTION="Create" OBJVIEW="Accounting Voucher View">
    <DATE>${esc(r.date)}</DATE>
    <VOUCHERTYPENAME>Receipt</VOUCHERTYPENAME>
    <VOUCHERNUMBER>${esc(r.receipt_no)}</VOUCHERNUMBER>
    <PARTYLEDGERNAME>${esc(r.party)}</PARTYLEDGERNAME>${led.join("")}
   </VOUCHER>
  </TALLYMESSAGE>`);
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
 <HEADER>
  <TALLYREQUEST>Import Data</TALLYREQUEST>
 </HEADER>
 <BODY>
  <IMPORTDATA>
   <REQUESTDESC>
    <REPORTNAME>Vouchers</REPORTNAME>
    <STATICVARIABLES><SVCURRENTCOMPANY>${esc(firm['legal_name'] ?? "")}</SVCURRENTCOMPANY></STATICVARIABLES>
   </REQUESTDESC>
   <REQUESTDATA>${entries.join("")}
   </REQUESTDATA>
  </IMPORTDATA>
 </BODY>
</ENVELOPE>`;
  }

return buildXml();
}
function ledgerXml(name: string, isDebit: boolean, amount: number, extra = ""): string {
  return `
    <ALLLEDGERENTRIES.LIST>
     <LEDGERNAME>${esc(name)}</LEDGERNAME>
     <ISDEEMEDPOSITIVE>${isDebit ? "Yes" : "No"}</ISDEEMEDPOSITIVE>
     <AMOUNT>${(isDebit ? amount : -amount).toFixed(2)}</AMOUNT>${extra}
    </ALLLEDGERENTRIES.LIST>`;
}
