import { fireEvent, render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(async () => []), permissions: ["finance:create"] }));
vi.mock("@/team/workspace", () => ({ useWorkspace: () => ({ tabs: { finance: "edit" }, permissions: mocks.permissions }) }));
vi.mock("@/team/copy", () => ({ useTeamCopy: () => ({ copy: (key: string) => key }) }));
vi.mock("@/team/data", () => ({ fetchPaymentProof: async () => ({ id: "proof-1", customer_id: "customer-1", order_id: "order-1", status: "pending", amount: 100, method: "cash", paid_on: "2026-12-10", firm_id: "firm-1" }), fetchOrder: async () => ({ id: "order-1", status: "approved", lines: [] }) }));
vi.mock("@/team/finance-decision", () => ({ FinanceDecision: () => null }));
vi.mock("@/team/rpc", async importOriginal => ({ ...await importOriginal<typeof import("@/team/rpc")>(), rpc: mocks.rpc }));
vi.mock("@/team/shell", () => ({ TeamShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>, TeamSkeleton: () => null, TeamError: ({ message }: { message: string }) => <p>{message}</p>, TeamField: ({ children }: { children: React.ReactNode }) => <label>{children}</label>, TeamTextarea: (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...props} />, TeamButton: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props}>{children}</button>, useOnlineAction: () => ({ online: true, requireOnline: () => true }) }));
import { PaymentDetailPage } from "@/team/payment-detail";
it("verifies a pending proof linked to an already approved order using the CC proof contract", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const view = render(<PaymentDetailPage proofId="proof-1" />);
  fireEvent.click(await view.findByRole("button", { name: "verify" }));
  await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("verify_payment_proof", { p_id: "proof-1" }));
  view.unmount(); vi.restoreAllMocks();
});