import { createFileRoute } from "@tanstack/react-router";
import { NotesPage } from "@/team/notes";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/notes")({head:()=>teamHead("Credit and debit notes","Sunrich note register and authorized pending-note decisions."),component:()=> <NotesPage/>});