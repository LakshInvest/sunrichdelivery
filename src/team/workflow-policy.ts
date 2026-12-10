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
export function allocationStockSufficient(lines: { id: string; product_id: string }[], splits: AllocationSplit[], stock: { unit_id: string; products: { product_id: string; free: number }[] }[]) {
  const totals = new Map<string, { unit: string; product: string; qty: number }>();
  for (const split of splits) {
    const line = lines.find((row) => row.id === split.line_id);
    if (!line || !split.unit_id || !Number.isFinite(split.qty) || split.qty <= 0) return false;
    const key = `${split.unit_id}:${line.product_id}`;
    totals.set(key, { unit: split.unit_id, product: line.product_id, qty: (totals.get(key)?.qty ?? 0) + split.qty });
  }
  return splits.length > 0 && [...totals.values()].every((row) => {
    const free = stock.find((unit) => unit.unit_id === row.unit)?.products.find((product) => product.product_id === row.product)?.free;
    return free !== undefined && Number.isFinite(free) && row.qty <= free;
  });
}
export function dispatchEditable(status: string, gateOut: boolean) { return !gateOut && ["allocated", "ready_to_deliver", "dispatched"].includes(status); }
export function shipmentValid(pickup: boolean, value: { vehicle_no: string; driver_mobile: string }) {
  return (pickup && !value.vehicle_no || /^[A-Z]{2}[0-9A-Z]{4,8}$/.test(value.vehicle_no)) && (pickup && !value.driver_mobile || /^\d{10}$/.test(value.driver_mobile));
}
export function financeDecisionArgs(orderId: string, approve: boolean, bank: string, reference: string, reason: string) {
  return { p_order_id: orderId, p_approve: approve, p_bank_account_id: approve ? bank || null : null, p_reference: approve ? reference.trim() || null : null, ...(!approve ? { p_reason: reason.trim() } : {}) };
}