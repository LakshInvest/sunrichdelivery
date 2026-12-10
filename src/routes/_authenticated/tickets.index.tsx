import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/tickets/")({ head: () => teamHead("Ticket queue", "Open Sunrich customer requests, assignment and status."), component: () => <RecordsPage kind="tickets" /> });
