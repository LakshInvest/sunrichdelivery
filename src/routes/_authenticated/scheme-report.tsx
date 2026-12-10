import { createFileRoute } from "@tanstack/react-router";
import { SchemeReportPage } from "@/team/scheme-report";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/scheme-report")({head:()=>teamHead("Scheme report","Sunrich scheme usage, discounts, free packs and order drill-down."),component:SchemeReportPage});