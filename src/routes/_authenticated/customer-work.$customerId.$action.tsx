import { createFileRoute } from "@tanstack/react-router";
import { CustomerWorkPage } from "@/team/customer-work";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/customer-work/$customerId/$action")({head:({params})=>teamHead(`Customer ${params.action}`,"Authorized Sunrich customer details, assignment, approvals and documents."),component:Page});
function Page(){const {customerId,action}=Route.useParams();return <CustomerWorkPage customerId={customerId} action={action}/>;}