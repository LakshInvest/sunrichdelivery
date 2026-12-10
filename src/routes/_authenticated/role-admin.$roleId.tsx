import { createFileRoute } from "@tanstack/react-router";
import { RoleAdminPage } from "@/team/role-admin";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/role-admin/$roleId")({head:()=>teamHead("Role permissions","Sunrich authorized role access and permissions."),component:Page});
function Page(){const {roleId}=Route.useParams();return <RoleAdminPage roleId={roleId}/>;}