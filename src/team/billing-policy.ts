export function canCancelInvoice(invoice: {status?:unknown;einv_status?:unknown;ewb_status?:unknown},partStatus?:string|null) {
  return invoice.status!=="cancelled"&&invoice.einv_status!=="generated"&&invoice.ewb_status!=="generated"&&Boolean(partStatus)&&!["delivered","closed"].includes(partStatus??"");
}
export function validNoteLines(lines:{id:string;qty:number;unit_price:number}[],values:Record<string,number>) {
  const paid=lines.filter(l=>l.unit_price>0);
  return paid.some(l=>(values[l.id]??0)>0)&&paid.every(l=>Number.isInteger(values[l.id]??0)&&(values[l.id]??0)>=0&&(values[l.id]??0)<=l.qty);
}