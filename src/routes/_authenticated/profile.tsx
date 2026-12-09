import { createFileRoute, Navigate } from "@tanstack/react-router";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => teamHead("Me", "Profile, language, notifications, devices and support."),
  component: () => <Navigate to="/me" replace />,
});
