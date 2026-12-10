export type AllocationSplit = { line_id: string; unit_id: string; qty: number };
export function allocationParts(splits: AllocationSplit[]) {
  return [...new Set(splits.map((s) => s.unit_id))].map((unit_id) => ({ unit_id, lines: splits.filter((s) => s.unit_id === unit_id).reduce<{ line_id: string; qty: number }[]>((rows, split) => {
    const old = rows.find((row) => row.line_id === split.line_id);
    if (old) old.qty += split.qty; else rows.push({ line_id: split.line_id, qty: split.qty });
    return rows;
  }, []) }));
}
export function allocationComplete(lines: { id: string; qty: number }[], splits: AllocationSplit[]) {
  return lines.length > 0 && splits.every((s) => s.unit_id && Number.isFinite(s.qty) && s.qty > 0 && lines.some((line) => line.id === s.line_id)) && lines.every((line) => Math.abs(splits.filter((s) => s.line_id === line.id).reduce((sum, s) => sum + s.qty, 0) - line.qty) < 0.000001);
}
export function shipmentValid(pickup: boolean, value: { vehicle_no: string; driver_mobile: string }) {
  return (pickup && !value.vehicle_no || /^[A-Z]{2}[0-9A-Z]{4,8}$/.test(value.vehicle_no)) && (pickup && !value.driver_mobile || /^\d{10}$/.test(value.driver_mobile));
}
export function financeDecisionArgs(orderId: string, approve: boolean, bank: string, reference: string, reason: string) {
  return { p_order_id: orderId, p_approve: approve, p_bank_account_id: approve ? bank || null : null, p_reference: approve ? reference.trim() || null : null, ...(!approve ? { p_reason: reason.trim() } : {}) };
}