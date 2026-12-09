import { createFileRoute } from "@tanstack/react-router";
import { MePage } from "@/team/me";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/me")({
  head: () => teamHead("Me", "Profile, language, notifications, devices and support."),
  component: MePage,
});
