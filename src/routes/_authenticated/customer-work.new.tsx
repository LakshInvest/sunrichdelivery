import { createFileRoute } from "@tanstack/react-router";
import { CustomerWorkPage } from "@/team/customer-work";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/customer-work/new")({head:()=>teamHead("Create customer","Create an authorized Sunrich customer using existing Command Center rules."),component:()=> <CustomerWorkPage/>});