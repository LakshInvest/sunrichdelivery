import { createFileRoute } from "@tanstack/react-router";
import { RoleAdminPage } from "@/team/role-admin";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/role-admin/new")({head:()=>teamHead("New role","Sunrich authorized role creation and plant scope."),component:()=> <RoleAdminPage create/>});