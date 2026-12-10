import type { Tabs } from "@/team/policy";

export function proofRights(tabs: Tabs, permissions: string[]) {
  const editable = ["edit", "delete"].includes(tabs["finance"] ?? "");
  const verify = editable && permissions.some(p => p === "finance:edit" || p === "finance:create");
  return { verify, reject: editable && (verify || permissions.includes("credit:approve")) };
}
export function independentProofAction(proofStatus: string, orderStatus?: string) {
  return proofStatus === "pending" && orderStatus !== "payment_submitted";
}
export function shipmentTransporterEdit(name: string) {
  return { transporter_name: name, transporter_id: null };
}