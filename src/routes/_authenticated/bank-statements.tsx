import { createFileRoute } from "@tanstack/react-router";
import { BankWorkPage } from "@/team/bank-work";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/bank-statements")({head:()=>teamHead("Bank statements","Sunrich authorized bank statements and financial records."),component:BankWorkPage});
