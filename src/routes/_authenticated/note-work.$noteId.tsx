import { createFileRoute } from "@tanstack/react-router";
import { NotesPage } from "@/team/notes";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/note-work/$noteId")({head:()=>teamHead("Note decision","Sunrich credit or debit note details and approval decision."),component:Page});
function Page(){const {noteId}=Route.useParams();return <NotesPage noteId={noteId}/>;}