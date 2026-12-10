import { createFileRoute } from "@tanstack/react-router";
import { TransporterPage } from "@/team/transporters";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/transporters/new")({ head: () => teamHead("Add transporter", "Create an authorized Sunrich transport partner."), component: () => <TransporterPage /> });