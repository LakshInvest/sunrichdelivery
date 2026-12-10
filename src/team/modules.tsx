import { Link } from "@tanstack/react-router";
import { Grid2X2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { visible, type Tabs } from "@/team/policy";
import { useWorkspace } from "@/team/workspace";

export const RECORD_MODULES = [
  { key: "prices", title: "Price plans", path: "/prices", tab: "prices" },
  { key: "customers", title: "Customers", path: "/customers", tab: "customers" },
  { key: "bills", title: "Bills", path: "/bills", tab: "bills" },
  { key: "notes", title: "Credit / debit notes", path: "/notes", tab: "bills" },
  { key: "receipts", title: "Receipts", path: "/receipts", tab: "bills" },
  { key: "reconciliation", title: "Reconciliation", path: "/reconciliation", tab: "finance" },
  { key: "bank-statements", title: "Bank statements", path: "/bank-statements", tab: "finance" },
  { key: "cash", title: "Cash", path: "/cash", tab: "finance" },
  { key: "cheques", title: "Cheques", path: "/cheques", tab: "finance" },
  { key: "tally", title: "Tally export", path: "/tally", tab: "finance" },
  { key: "fleet", title: "Fleet", path: "/fleet", tab: "dispatch" },
  { key: "transporters", title: "Transporters", path: "/transporters", tab: "dispatch" },
  { key: "outstanding", title: "Outstanding", path: "/outstanding", tab: "finance" },
  { key: "role-admin", title: "Role administration", path: "/role-admin", tab: "settings" },
  { key: "opening-balances", title: "Opening balances", path: "/opening-balances", tab: "finance" },
  { key: "opening-import", title: "Import openings / jars", path: "/opening-import", tab: "finance" },
  { key: "tickets", title: "Tickets", path: "/tickets", tab: "tickets" },
  { key: "reports", title: "Reports", path: "/reports", tab: "reports" },
  { key: "scheme-report", title: "Scheme usage report", path: "/scheme-report", tab: "reports" },
  { key: "all-orders", title: "All orders", path: "/all-orders", tab: "all_orders" },
] as const;
export function availableModules(tabs: Tabs) { return RECORD_MODULES.filter((module) => visible(tabs, module.tab) || (module.key === "receipts" && visible(tabs, "finance")) || (module.key === "transporters" && visible(tabs, "allocation"))); }
export function TeamModules() {
  const { tabs } = useWorkspace();
  const modules = availableModules(tabs);
  if (!modules.length) return null;
  return <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="text-primary-foreground" aria-label="Modules" title="Modules"><Grid2X2 /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{modules.map((module) => <DropdownMenuItem key={module.key} asChild><Link to={module.path as never} className="min-h-11">{module.title}</Link></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;
}
