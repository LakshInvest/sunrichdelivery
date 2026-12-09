import { createFileRoute } from "@tanstack/react-router";
import { StockPage } from "@/team/stock";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/stock")({
  head: () => teamHead("Stock", "Plant stock, free quantities and stock corrections."),
  component: StockPage,
});
