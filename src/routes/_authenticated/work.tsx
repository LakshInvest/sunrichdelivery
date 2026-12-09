import { createFileRoute } from "@tanstack/react-router";
import { WorkPage } from "@/team/work";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/work")({
  head: () => teamHead("Work", "Your current role queue and daily actions."),
  component: WorkPage,
});
