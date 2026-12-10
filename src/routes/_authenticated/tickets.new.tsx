import { createFileRoute } from "@tanstack/react-router";
import { TicketCreatePage } from "@/team/ticket-create";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/tickets/new")({head:()=>teamHead("Create ticket","Start an authorized Sunrich customer support or approval request."),component:TicketCreatePage});