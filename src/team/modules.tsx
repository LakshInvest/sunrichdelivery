import { Link } from "@tanstack/react-router";
import { Grid2X2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { visible, type Tabs } from "@/team/policy";
import { useWorkspace } from "@/team/workspace";

export const RECORD_MODULES = [
  { key: "customers", title: "Customers", path: "/customers", tab: "customers" },
  { key: "bills", title: "Bills", path: "/bills", tab: "bills" },
  { key: "notes", title: "Credit / debit notes", path: "/notes", tab: "bills" },
  { key: "receipts", title: "Receipts", path: "/receipts", tab: "bills" },
  { key: "reconciliation", title: "Reconciliation", path: "/reconciliation", tab: "finance" },
  { key: "opening-balances", title: "Opening balances", path: "/opening-balances", tab: "finance" },
  { key: "tickets", title: "Tickets", path: "/tickets", tab: "tickets" },
  { key: "reports", title: "Reports", path: "/reports", tab: "reports" },
  { key: "all-orders", title: "All orders", path: "/all-orders", tab: "all_orders" },
] as const;
export function availableModules(tabs: Tabs) { return RECORD_MODULES.filter((module) => visible(tabs, module.tab) || (module.key === "receipts" && visible(tabs, "finance"))); }
export function TeamModules() {
  const { tabs } = useWorkspace();
  const modules = availableModules(tabs);
  if (!modules.length) return null;
  return <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="text-primary-foreground" aria-label="Modules" title="Modules"><Grid2X2 /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{modules.map((module) => <DropdownMenuItem key={module.key} asChild><Link to={module.path as never} className="min-h-11">{module.title}</Link></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;
}
