import { expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ ranges: [] as [number, number][] }));
vi.mock("@/team/rpc", async () => {
  const actual = await vi.importActual<typeof import("@/team/rpc")>("@/team/rpc");
  const query = { select: () => query, is: () => query, not: () => query, in: () => query, order: () => query, range: async (from: number, to: number) => {
    state.ranges.push([from, to]);
    return { data: from === 0 ? [{ id: "order-1", lines: [] }, { id: "order-2", lines: [] }] : [{ id: "order-3", lines: [] }], error: null };
  } };
  return { ...actual, table: () => query };
});
import { fetchSalesOrders } from "@/team/data";
it("continues to the next page instead of dropping orders beyond the first batch", async () => {
  const rows = await fetchSalesOrders(2);
  expect(rows.map((row) => row.id)).toEqual(["order-1", "order-2", "order-3"]);
  expect(state.ranges).toEqual([[0, 1], [2, 3]]);
});
