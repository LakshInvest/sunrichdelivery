import { createFileRoute } from "@tanstack/react-router";
import { ReconciliationPage } from "@/team/reconciliation";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/reconciliation")({head:()=>teamHead("Reconciliation","Sunrich payment reconciliation, matching status and issue tracking."),component:ReconciliationPage});