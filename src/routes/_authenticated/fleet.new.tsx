import { createFileRoute } from "@tanstack/react-router";
import { VehiclePage } from "@/team/fleet";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/fleet/new")({head:()=>teamHead("Add vehicle","Sunrich authorized dispatch vehicle registration."),component:()=> <VehiclePage/>});