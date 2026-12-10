import { createFileRoute } from "@tanstack/react-router";
import { TreasuryPage } from "@/team/treasury";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/cash")({head:()=>teamHead("Cash management","Sunrich authorized cash management and financial records."),component:()=> <TreasuryPage kind="cash"/>});
