import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/tickets")({ head: () => teamHead("Tickets", "Sunrich customer requests and authorized replies."), component: Outlet });
