import { createFileRoute } from "@tanstack/react-router";
import { OrderSuccessStep } from "@/team/new-order";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/new-order/success")({
  head: () => teamHead("Order sent", "Your order was sent to Sunrich."),
  component: OrderSuccessStep,
});
