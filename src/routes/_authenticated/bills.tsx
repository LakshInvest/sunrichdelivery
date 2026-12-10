import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/bills")({
  head: () => teamHead("Bills", "Authorized Sunrich Team bills from Command Center."),
  component: () => <RecordsPage kind="bills" />,
});
