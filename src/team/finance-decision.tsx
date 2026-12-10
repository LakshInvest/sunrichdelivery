import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { TeamOrder } from "@/team/data";
import { asRows, errorMessage, rpc } from "@/team/rpc";
import { financeDecisionArgs } from "@/team/workflow-policy";
import { useTeamCopy } from "@/team/copy";
import { canDecideFinance } from "@/team/policy";
import { useWorkspace } from "@/team/workspace";
import { TeamButton, TeamError, TeamField, TeamInput, TeamSelect, TeamTextarea, useOnlineAction } from "@/team/shell";

type Bank = { id?: string; bank_account_id?: string; bank_name: string; account_number?: string; account_last4?: string; suggested?: boolean; firm_name?: string };
export function FinanceDecision({ order, onSaved }: { order: TeamOrder; onSaved: () => Promise<void> }) {
  const { canWork, tabs, permissions } = useWorkspace();
  const allowed = canWork("FINANCE") && canDecideFinance(tabs, permissions);
  const { copy } = useTeamCopy();
  const { requireOnline, online } = useOnlineAction();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [bank, setBank] = useState("");
  const [reference, setReference] = useState(order.proofs.at(-1)?.reference ?? "");
  const [reason, setReason] = useState("");
  const [reject, setReject] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (order.status !== "payment_submitted") return;
    void rpc("cc_finance_bank_options", { p_order_id: order.id }).then((data) => { const rows = asRows<Bank>(data); setBanks(rows); const suggested = rows.find((row) => row.suggested); setBank(suggested?.id ?? suggested?.bank_account_id ?? ""); }).catch((cause) => setError(errorMessage(cause)));
  }, [order.id, order.status]);
  if (!allowed || order.status !== "payment_submitted") return null;
  const save = async () => {
    if (!allowed || !requireOnline() || (reject && !reason.trim())) return;
    setBusy(true); setError(null);
    try { await rpc("cc_finance_decide", financeDecisionArgs(order.id, !reject, bank, reference, reason)); toast.success(copy("saved")); await onSaved(); }
    catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); }
  };
  return <section className="team-action-card grid gap-3"><h2 className="font-display text-lg font-bold">{copy("paymentsVerify")}</h2>{reject ? <TeamField label={copy("reason")}><TeamTextarea value={reason} onChange={(e) => setReason(e.target.value)} /></TeamField> : <><TeamField label={copy("bankAccount")}><TeamSelect value={bank} onChange={(e) => setBank(e.target.value)}><option value="">{copy("bankAccount")}</option>{banks.map((row) => <option key={row.id ?? row.bank_account_id} value={row.id ?? row.bank_account_id}>{[row.bank_name, row.account_last4 ?? row.account_number?.slice(-4), row.firm_name].filter(Boolean).join(" · ")}</option>)}</TeamSelect></TeamField><TeamField label={copy("utr")}><TeamInput value={reference} onChange={(e) => setReference(e.target.value)} /></TeamField></>}<div className="grid grid-cols-2 gap-2"><TeamButton variant="outline" onClick={() => setReject((old) => !old)}>{copy(reject ? "back" : "reject")}</TeamButton><TeamButton variant={reject ? "danger" : "primary"} disabled={!online || busy || (reject && !reason.trim())} onClick={() => void save()}>{copy(busy ? "loading" : reject ? "reject" : "verify")}</TeamButton></div>{error && <TeamError message={error} />}</section>;
}
