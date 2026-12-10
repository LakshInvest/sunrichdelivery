import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/receipts")({
  head: () => teamHead("Receipts", "Authorized Sunrich Team receipts from Command Center."),
  component: () => <Outlet />,
});
