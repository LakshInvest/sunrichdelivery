import { createFileRoute } from "@tanstack/react-router";
import { PricesPage } from "@/team/prices";
import { teamHead } from "@/team/head";
export const Route = createFileRoute("/_authenticated/prices")({ head: () => teamHead("Price plans", "Sunrich effective-dated product rates, geographic overrides and pricing history."), component: PricesPage });