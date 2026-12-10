import { createFileRoute } from "@tanstack/react-router";
import { CCReportsPage } from "@/team/cc-reports";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/reports/")({head:()=>teamHead("Command Center reports","All authorized Sunrich reports with date, plant and customer filters."),component:()=> <CCReportsPage/>});