import { createFileRoute } from "@tanstack/react-router";
import { CCReportsPage } from "@/team/cc-reports";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/reports/$reportKey")({head:({params})=>teamHead(`${params.reportKey.replaceAll("_"," ")} report`,"Filtered Sunrich Command Center report, totals, details and CSV export."),component:Page});
function Page(){const {reportKey}=Route.useParams();return <CCReportsPage reportKey={reportKey}/>;}