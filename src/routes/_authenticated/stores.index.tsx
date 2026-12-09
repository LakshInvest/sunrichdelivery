import { createFileRoute } from "@tanstack/react-router";
import { StoresPage } from "@/team/stores";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/stores/")({
  validateSearch: (search: Record<string, unknown>): { member?: string } => typeof search["member"] === "string" ? { member: search["member"] } : {},
  head: () => teamHead("Stores", "Search your stores, balances, bills and recent orders."),
  component: () => {
    const { member } = Route.useSearch();
    return <StoresPage {...(member ? { memberId: member } : {})} />;
  },
});
