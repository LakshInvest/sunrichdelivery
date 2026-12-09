import { createFileRoute } from "@tanstack/react-router";
import { ReviewStep } from "@/team/new-order";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/new-order/review")({
  head: () => teamHead("Review order", "Review products, delivery date, fulfilment and note."),
  component: ReviewStep,
});
