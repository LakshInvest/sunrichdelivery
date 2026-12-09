import { createFileRoute } from "@tanstack/react-router";
import { CatalogueStep } from "@/team/new-order";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/new-order/catalogue")({
  head: () => teamHead("Choose products", "Choose catalogue products and box quantities."),
  component: CatalogueStep,
});
