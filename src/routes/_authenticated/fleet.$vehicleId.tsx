import { createFileRoute } from "@tanstack/react-router";
import { VehiclePage } from "@/team/fleet";
import { teamHead } from "@/team/head";
export const Route=createFileRoute("/_authenticated/fleet/$vehicleId")({head:()=>teamHead("Vehicle details","Sunrich vehicle details, expiry dates and trip history."),component:Page});
function Page(){const {vehicleId}=Route.useParams();return <VehiclePage vehicleId={vehicleId}/>;}