import { createFileRoute } from "@tanstack/react-router";
import { TransporterPage } from "@/team/transporters";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/transporters/$transporterId")({ head: () => teamHead("Edit transporter", "Maintain an authorized Sunrich transport partner's details."), component: Page });
function Page() { const { transporterId } = Route.useParams(); return <TransporterPage transporterId={transporterId} />; }