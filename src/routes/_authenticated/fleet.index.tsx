import { createFileRoute } from "@tanstack/react-router";
import { FleetPage } from "@/team/fleet";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/fleet/")({head:()=>teamHead("Vehicles","Sunrich authorized fleet and vehicle master records."),component:FleetPage});