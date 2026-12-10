import { type Tabs, visible } from "@/team/policy";

export function canReadTransporters(tabs: Tabs) {
  return visible(tabs, "dispatch") || visible(tabs, "allocation");
}
export function canWriteTransporters(tabs: Tabs, permissions: string[]) {
  return (["dispatch", "allocation"] as const).some((tab) =>
    ["edit", "delete"].includes(tabs[tab] ?? "") && permissions.includes(`${tab}:edit`));
}
export type TransporterDraft = { name: string; transporter_id: string; contact_name: string; mobile: string; city: string; is_active: boolean };
export function transporterPayload(form: TransporterDraft, companyId: string) {
  if (!companyId) throw new Error("Company unavailable.");
  if (!form.name.trim()) throw new Error("Transporter name is required.");
  const tax = form.transporter_id.trim().toUpperCase();
  if (tax && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(tax)) throw new Error("Enter a valid transporter GSTIN.");
  const mobile = form.mobile.replace(/\D/g, "").replace(/^(?:0091|91)(?=\d{10}$)/, "");
  if (form.mobile.trim() && !/^[6-9]\d{9}$/.test(mobile)) throw new Error("Enter a valid 10-digit mobile number.");
  return { company_id: companyId, name: form.name.trim(), transporter_id: tax || null, contact_name: form.contact_name.trim() || null, mobile: mobile || null, city: form.city.trim() || null, is_active: form.is_active };
}