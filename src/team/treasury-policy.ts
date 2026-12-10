export function chequeActionAllowed(status: string, action: "deposit" | "clear" | "bounce") {
  return action === "deposit" ? status === "pending" : status === "deposited";
}
export function positiveAmount(value: string) { const n=Number(value); return Number.isFinite(n)&&n>0; }