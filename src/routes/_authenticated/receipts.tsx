import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/receipts")({
  head: () => teamHead("Receipts", "Authorized Sunrich Team receipts from Command Center."),
  component: () => <RecordsPage kind="receipts" />,
});
