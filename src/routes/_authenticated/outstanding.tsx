import { createFileRoute } from "@tanstack/react-router";
import { OutstandingPage } from "@/team/outstanding";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/outstanding")({ head: () => teamHead("Outstanding", "Sunrich historical customer dues and ageing by firm and date."), component: OutstandingPage });