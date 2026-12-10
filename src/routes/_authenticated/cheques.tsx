import { createFileRoute } from "@tanstack/react-router";
import { TreasuryPage } from "@/team/treasury";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/cheques")({head:()=>teamHead("Cheques","Sunrich authorized cheques and financial records."),component:()=> <TreasuryPage kind="cheques"/>});
