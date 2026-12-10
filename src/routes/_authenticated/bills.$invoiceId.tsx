import { createFileRoute } from "@tanstack/react-router";
import { BillDetailPage } from "@/team/bill-detail";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/bills/$invoiceId")({head:()=>teamHead("Invoice details","Sunrich invoice taxes, GST references, credit notes and PDF downloads."),component:Page});
function Page(){const {invoiceId}=Route.useParams();return <BillDetailPage invoiceId={invoiceId}/>;}