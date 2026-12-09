import { createFileRoute } from "@tanstack/react-router";
import { OrdersPage } from "@/team/orders";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/orders/")({
  head: () => teamHead("Orders", "Track order status, amounts, delivery and bills."),
  component: OrdersPage,
});
