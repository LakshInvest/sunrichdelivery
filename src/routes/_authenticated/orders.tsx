import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/orders")({
  head: () => teamHead("Orders", "Track order status, amounts, delivery and bills."),
  component: () => <Outlet />,
});
