import { expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ result: { data: null as Record<string, unknown> | null, error: null as { message: string } | null } }));
vi.mock("@/team/rpc", async () => {
  const actual = await vi.importActual<typeof import("@/team/rpc")>("@/team/rpc");
  return { ...actual, table: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => mock.result }) }) }) };
});
import { fetchOrder, fetchPaymentProof, fetchStore } from "@/team/data";
it("handles a hidden order without a JSON-object coercion error or granting access", async () => {
  await expect(fetchOrder("hidden-order")).rejects.toThrow("This order is not available to your account in its current stage.");
});
it("handles a hidden proof without a JSON-object coercion error", async () => {
  await expect(fetchPaymentProof("hidden-proof")).rejects.toThrow("This payment proof is not available to your account.");
});
it("handles a hidden customer without a JSON-object coercion error", async () => {
  await expect(fetchStore("hidden-customer")).rejects.toThrow("This customer is not available to your account.");
});
