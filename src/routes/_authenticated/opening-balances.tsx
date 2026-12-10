import { createFileRoute } from "@tanstack/react-router";
import { OpeningBalancesPage } from "@/team/finance-record";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/opening-balances")({head:()=>teamHead("Opening balances","Authorized Sunrich customer opening balance register and entry."),component:OpeningBalancesPage});