import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/reports")({
  head: () => teamHead("Reports", "Authorized Sunrich Team reports from Command Center."),
  component: () => <Outlet />,
});
