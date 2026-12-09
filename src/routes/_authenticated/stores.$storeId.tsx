import { createFileRoute } from "@tanstack/react-router";
import { StoreDetailPage } from "@/team/stores";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/stores/$storeId")({
  validateSearch: (search: Record<string, unknown>): { member?: string } => typeof search["member"] === "string" ? { member: search["member"] } : {},
  head: () => teamHead("Store detail", "Store contact, outstanding balance, open bills, orders and ledger."),
  component: () => {
    const { storeId } = Route.useParams();
    const { member } = Route.useSearch();
    return <StoreDetailPage storeId={storeId} {...(member ? { memberId: member } : {})} />;
  },
});
