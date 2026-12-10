import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/fleet")({head:()=>teamHead("Fleet","Sunrich vehicle records and dispatch fleet."),component:Outlet});