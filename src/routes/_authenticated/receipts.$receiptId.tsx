import { createFileRoute } from "@tanstack/react-router";
import { ReceiptDetailPage } from "@/team/finance-record";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/receipts/$receiptId")({head:()=>teamHead("Receipt allocation","Sunrich receipt details and allocation of unallocated payments."),component:Page});
function Page(){const {receiptId}=Route.useParams();return <ReceiptDetailPage receiptId={receiptId}/>;}