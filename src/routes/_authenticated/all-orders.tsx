import { createFileRoute } from "@tanstack/react-router";
import { AllOrdersPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/all-orders")({
  head: () => teamHead("All orders", "Authorized Sunrich Team all orders from Command Center."),
  component: () => <AllOrdersPage />,
});
