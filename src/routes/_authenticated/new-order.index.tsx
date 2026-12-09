import { createFileRoute } from "@tanstack/react-router";
import { PickStoreStep } from "@/team/new-order";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/new-order/")({
  validateSearch: (search: Record<string, unknown>): { store?: string } => typeof search["store"] === "string" ? { store: search["store"] } : {},
  head: () => teamHead("New order", "Choose a store for a salesman order."),
  component: () => {
    const { store } = Route.useSearch();
    return <PickStoreStep {...(store ? { initialStore: store } : {})} />;
  },
});
