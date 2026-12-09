import { createFileRoute } from "@tanstack/react-router";
import { TeamHome } from "@/team/home";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/")({
  head: () => teamHead("Home", "Your role-based Sunrich Team home, sales and daily work."),
  component: TeamHome,
});
