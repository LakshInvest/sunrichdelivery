export type GstBill = { status?: unknown; customer_gstin?: unknown; einv_status?: unknown; ewb_status?: unknown; ack_date?: unknown };
export function gstActions(bill: GstBill, rights: {create:boolean;approve:boolean}, now=Date.now()) {
  const ack=typeof bill.ack_date==="string"?Date.parse(bill.ack_date):NaN;
  return {generate:bill.status!=="cancelled"&&rights.create&&!!bill.customer_gstin&&["none","failed"].includes(String(bill.einv_status??"none")),eway:bill.status!=="cancelled"&&rights.create&&["none","failed"].includes(String(bill.ewb_status??"none")),cancel:rights.approve&&bill.einv_status==="generated"&&Number.isFinite(ack)&&now>=ack&&now-ack<24*3600_000};
}