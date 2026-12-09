import { createFileRoute } from "@tanstack/react-router";
import { NewOrderProvider } from "@/team/new-order";

export const Route = createFileRoute("/_authenticated/new-order")({ component: NewOrderProvider });
