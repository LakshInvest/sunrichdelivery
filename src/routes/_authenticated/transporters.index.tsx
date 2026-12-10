import { createFileRoute } from "@tanstack/react-router";
import { TransportersPage } from "@/team/transporters";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/transporters/")({ head: () => teamHead("Transporter directory", "Search Sunrich transporters and authorized partner details."), component: TransportersPage });