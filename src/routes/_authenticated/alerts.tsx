import { createFileRoute } from "@tanstack/react-router";
import { AlertsPage } from "@/team/alerts";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/alerts")({
  head: () => teamHead("Alerts", "Sunrich Team notifications and record links."),
  component: AlertsPage,
});
