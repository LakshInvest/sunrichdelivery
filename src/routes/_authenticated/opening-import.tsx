import { createFileRoute } from "@tanstack/react-router";
import { OpeningImportPage } from "@/team/opening-import";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/opening-import")({head:()=>teamHead("Import openings","Sunrich validated Excel and CSV opening balances and jars."),component:OpeningImportPage});