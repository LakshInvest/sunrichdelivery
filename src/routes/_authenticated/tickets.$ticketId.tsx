import { createFileRoute } from "@tanstack/react-router";
import { TicketPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/tickets/$ticketId")({ head: () => teamHead("Ticket details", "Sunrich customer request, conversation and authorized actions."), component: Ticket });
function Ticket() { const { ticketId } = Route.useParams(); return <TicketPage ticketId={ticketId} />; }
