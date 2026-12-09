import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/stores")({
  head: () => teamHead("Stores", "Search your stores, balances, bills and recent orders."),
  component: () => <Outlet />,
});
