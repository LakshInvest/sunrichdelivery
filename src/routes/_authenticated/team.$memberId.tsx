import { createFileRoute } from "@tanstack/react-router";
import { TeamMemberPage } from "@/team/stores";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/team/$memberId")({
  head: () => teamHead("Salesman detail", "Team member sales totals and store list."),
  component: () => <TeamMemberPage memberId={Route.useParams().memberId} />,
});
