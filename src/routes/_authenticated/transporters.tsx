import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/transporters")({ head: () => teamHead("Transporters", "Sunrich authorized transport partners and contact records."), component: Outlet });