import { createFileRoute } from "@tanstack/react-router";
import { RoleAdminPage } from "@/team/role-admin";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/role-admin/")({head:()=>teamHead("Role administration","Sunrich Command Center roles and assigned tab permissions."),component:RoleAdminPage});