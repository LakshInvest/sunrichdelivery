import { createFileRoute } from "@tanstack/react-router";
import { StatementPage } from "@/team/statement";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/statements/$customerId")({head:()=>teamHead("Customer statement","Sunrich customer ledger, running balances and financial exports."),component:Page});
function Page(){const {customerId}=Route.useParams();return <StatementPage customerId={customerId}/>;}
