import type { Tabs } from "@/team/policy";
export type DispatchFields = { unit_id: string; vehicle_id: string | null; vehicle_no: string; driver_user_id: string | null; driver_name: string; driver_mobile: string; transporter_id: string | null; lr_no: string };
export function canBulkDispatch(tabs: Tabs, permissions: string[]) {
  return ["edit", "delete"].includes(tabs["dispatch"] ?? "") && permissions.includes("dispatch:create");
}
export function dispatchPayload(ids: string[], fields: DispatchFields) {
  if (!ids.length) throw new Error("Choose at least one order.");
  if (!fields.unit_id) throw new Error("Choose a dispatch outlet.");
  if (!fields.driver_name.trim()) throw new Error("Enter the driver name.");
  if (!fields.vehicle_id && !fields.vehicle_no.trim()) throw new Error("Enter the vehicle number.");
  if (fields.driver_mobile && !/^\d{10}$/.test(fields.driver_mobile)) throw new Error("Driver mobile must have 10 digits.");
  return { p_order_ids: ids, p: { ...fields, driver_name: fields.driver_name.trim(), vehicle_no: fields.vehicle_no.trim().toUpperCase(), driver_mobile: fields.driver_mobile || null, lr_no: fields.lr_no.trim() || null } };
}