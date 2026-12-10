import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/reports")({
  head: () => teamHead("Reports", "Authorized Sunrich Team reports from Command Center."),
  component: () => <ReportsPage />,
});
