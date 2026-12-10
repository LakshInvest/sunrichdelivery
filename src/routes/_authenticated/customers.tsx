import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/customers")({
  head: () => teamHead("Customers", "Authorized Sunrich Team customers from Command Center."),
  component: () => <RecordsPage kind="customers" />,
});
