export type AllocationDraft = { lines: { id:string; qty:number }[]; splits:{line_id:string;unit_id:string;qty:number}[]; note:string };
export function validAllocationDraft(value:unknown,lines:{id:string;qty:number}[]):value is AllocationDraft {
  if(!value||typeof value!=="object"||!("lines" in value)||!("splits" in value)||!("note" in value)||typeof value.note!=="string"||!Array.isArray(value.lines)||!Array.isArray(value.splits))return false;
  const savedLines=value.lines;
  if(savedLines.length!==lines.length||!lines.every(l=>savedLines.some((r:unknown)=>r&&typeof r==="object"&&"id" in r&&"qty" in r&&r.id===l.id&&r.qty===l.qty)))return false;
  return value.splits.every((r:unknown)=>r&&typeof r==="object"&&"line_id" in r&&"unit_id" in r&&"qty" in r&&typeof r.line_id==="string"&&lines.some(l=>l.id===r.line_id)&&typeof r.unit_id==="string"&&typeof r.qty==="number"&&Number.isFinite(r.qty)&&r.qty>=0);
}
export function allocationDraftKey(userId:string,orderId:string){return `sunrich.allocation.${userId}.${orderId}`;}