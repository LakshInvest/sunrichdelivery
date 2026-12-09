import { createFileRoute } from "@tanstack/react-router";
import { PaymentDetailPage } from "@/team/payment-detail";
import { teamHead } from "@/team/head";

export const Route = createFileRoute("/_authenticated/payments/$proofId")({
  head: () => teamHead("Payment verification", "Review payment proof, order, outstanding balance and decision."),
  component: () => <PaymentDetailPage proofId={Route.useParams().proofId} />,
});
