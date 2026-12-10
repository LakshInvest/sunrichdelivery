import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/role-admin")({head:()=>teamHead("Roles","Sunrich authorized role administration."),component:Outlet});