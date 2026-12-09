import { createFileRoute } from "@tanstack/react-router";
import { OrderDetailPage } from "@/team/order-detail";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/orders/$orderId")({
  head: () => teamHead("Order detail", "Order items, amounts, history, customer and role actions."),
  component: () => <OrderDetailPage orderId={Route.useParams().orderId} />,
});
