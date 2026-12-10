import { createFileRoute } from "@tanstack/react-router";
import { TallyPage } from "@/team/tally";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/tally")({head:()=>teamHead("Tally export","Sunrich authorized tally export and financial records."),component:TallyPage});
