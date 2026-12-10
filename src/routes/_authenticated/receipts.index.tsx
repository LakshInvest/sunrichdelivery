import { createFileRoute } from "@tanstack/react-router";
import { RecordsPage } from "@/team/records";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/receipts/")({head:()=>teamHead("Receipt register","Sunrich receipt history and manual allocation details."),component:()=> <RecordsPage kind="receipts"/>});