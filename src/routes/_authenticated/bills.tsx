import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/bills")({
  head: () => teamHead("Bills", "Authorized Sunrich Team bills from Command Center."),
  component: () => <Outlet />,
});
