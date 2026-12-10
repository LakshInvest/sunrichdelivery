import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/bills/")({head:()=>teamHead("Invoice register","Sunrich invoices, paid amounts and outstanding balances."),component:()=> <RecordsPage kind="bills"/>});