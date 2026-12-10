export const WORK_AREAS = ["SALESMAN", "ASM", "SALES", "FINANCE", "ALLOCATION", "DISPATCH", "DELIVERY", "STOCK", "DRIVER", "LOADER", "SECURITY", "DIRECTOR"] as const;
export type WorkArea = (typeof WORK_AREAS)[number];
export type Tabs = Record<string, string>;

export const AREA_LABELS: Record<WorkArea, string> = {
  SALESMAN: "Salesman",
  ASM: "ASM",
  SALES: "Sales desk",
  FINANCE: "Finance",
  ALLOCATION: "Allocation",
  DISPATCH: "Dispatch",
  DELIVERY: "Delivery",
  STOCK: "Stock",
  DRIVER: "Driver",
  LOADER: "Loader",
  SECURITY: "Security",
  DIRECTOR: "Manager / Director",
};

const AREA_ORDER: WorkArea[] = ["SALESMAN", "ASM", "SALES", "FINANCE", "ALLOCATION", "DISPATCH", "DELIVERY", "STOCK", "SECURITY", "DRIVER", "LOADER", "DIRECTOR"];

export function visible(tabs: Tabs, key: string): boolean {
  const value = tabs[key];
  return value === "view" || value === "edit" || value === "delete";
}

function anyPermission(permissions: Set<string>, values: string[]): boolean {
  return values.some((value) => permissions.has(value));
}


export function availableAreas(input: { roles: string[]; permissions: string[]; tabs: Tabs; isSales?: boolean }): WorkArea[] {
  const roles = new Set(input.roles.map((r) => r.toUpperCase()));
  const permissions = new Set(input.permissions);
  const areas = new Set<WorkArea>();
  if (roles.has("SALESMAN")) areas.add("SALESMAN");
  if (roles.has("ASM")) areas.add("ASM");
  // CC tabs are authoritative. Role names and broad identity flags are not grants.
  if (visible(input.tabs, "sales")) areas.add("SALES");
  if (visible(input.tabs, "finance")) areas.add("FINANCE");
  if (visible(input.tabs, "allocation")) areas.add("ALLOCATION");
  if (visible(input.tabs, "dispatch")) areas.add("DISPATCH");
  if (visible(input.tabs, "delivery")) areas.add("DELIVERY");
  if (visible(input.tabs, "stock")) areas.add("STOCK");
  if (roles.has("DRIVER")) areas.add("DRIVER");
  if (roles.has("LOADER")) areas.add("LOADER");
  if (roles.has("SECURITY") || anyPermission(permissions, ["gate:create", "gate:view"])) areas.add("SECURITY");
  if (visible(input.tabs, "dashboard")) areas.add("DIRECTOR");
  return AREA_ORDER.filter((area) => areas.has(area));
}

export function preferredArea(areas: WorkArea[], saved: string | null): WorkArea | null {
  return areas.find((area) => area === saved) ?? areas.find((area) => area === "DIRECTOR") ?? areas[0] ?? null;
}

export function canEditArea(area: WorkArea, permissions: string[], roles: string[]): boolean {
  const perms = new Set(permissions);
  const requirements: Partial<Record<WorkArea, string[]>> = {
    SALES: ["quotes:edit", "quotes:create"],
    FINANCE: ["finance:edit", "finance:create", "finance:approve"],
    ALLOCATION: ["allocation:edit", "allocation:create"],
    DISPATCH: ["dispatch:edit", "dispatch:create"],
    DELIVERY: ["pod:create", "dispatch:edit"],
    STOCK: ["stock:edit", "stock:create", "stock:work", "production:create"],
    SECURITY: ["gate:create"],
  };
  return (requirements[area] ?? []).some((p) => perms.has(p));
}

export function canWorkArea(area: WorkArea, tabs: Tabs, permissions: string[]): boolean {
  const key = { SALES: "sales", FINANCE: "finance", ALLOCATION: "allocation", DISPATCH: "dispatch", DELIVERY: "delivery", STOCK: "stock" }[area as "SALES" | "FINANCE" | "ALLOCATION" | "DISPATCH" | "DELIVERY" | "STOCK"];
  if (key && tabs[key] !== "edit" && tabs[key] !== "delete") return false;
  return canEditArea(area, permissions, []);
}

export function mayOpenTeamPath(path: string, area: WorkArea | null, areas: WorkArea[], tabs: Tabs = {}): boolean {
  if (path === "/prices") return visible(tabs, "prices");
  if (path.startsWith("/transporters")) return visible(tabs, "dispatch") || visible(tabs, "allocation");
  if (path === "/outstanding") return visible(tabs, "finance");
  if (path.startsWith("/fleet")) return visible(tabs, "dispatch");
  if (path.startsWith("/role-admin")) return visible(tabs, "settings");
  if (path === "/opening-import") return visible(tabs, "finance");
  if (path === "/scheme-report") return visible(tabs, "reports");
  if (["/bank-statements", "/cash", "/cheques", "/tally"].includes(path) || path.startsWith("/statements/")) return visible(tabs, "finance");
  if (path.startsWith("/receipts") || path === "/opening-balances" || path === "/reconciliation") return visible(tabs, "finance") || visible(tabs, "bills");
  const recordTab = path.startsWith("/tickets") ? "tickets" : path === "/customers" || path.startsWith("/customer-work") ? "customers" : (path.startsWith("/bills") || path === "/notes" || path.startsWith("/note-work/")) ? "bills" : path.startsWith("/reports") ? "reports" : path === "/all-orders" ? "all_orders" : null;
  if (recordTab) return visible(tabs, recordTab);
  if (!area) return ["/", "/me", "/profile", "/alerts", "/pending-sync"].includes(path);
  if (path.startsWith("/new-order") || path === "/stores" || path.startsWith("/team/")) return area === "SALESMAN" || area === "ASM";
  if (path.startsWith("/payments/")) return visible(tabs, "finance");
  if (path.startsWith("/driver") || path === "/my-qr") return areas.includes("DRIVER") || path === "/my-qr";
  if (path.startsWith("/loader")) return areas.includes("LOADER");
  if (path.startsWith("/security")) return areas.includes("SECURITY");
  if (path === "/stock") return area === "STOCK";
  return true;
}

export function workPath(area: WorkArea): string {
  if (area === "DRIVER") return "/driver";
  if (area === "LOADER") return "/loader";
  if (area === "SECURITY") return "/security";
  if (area === "STOCK") return "/stock";
  return "/work";
}

export function thirdTab(area: WorkArea): "stores" | "orders" | null {
  if (area === "SALESMAN" || area === "ASM") return "stores";
  if (["DRIVER", "LOADER", "SECURITY", "STOCK"].includes(area)) return null;
  return "orders";
}

export function isMoneyOrStatusArea(area: WorkArea): boolean {
  return ["SALES", "FINANCE", "ALLOCATION", "DISPATCH", "DELIVERY", "STOCK"].includes(area);
}

export function canDecideFinance(tabs: Tabs, permissions: string[]): boolean {
  return canWorkArea("FINANCE", tabs, permissions) && permissions.some((p) => p === "finance:approve" || p === "finance:edit");
}
export function canRecordReceipt(tabs: Tabs, permissions: string[]): boolean {
  return canWorkArea("FINANCE", tabs, permissions) && permissions.includes("finance:create");
}
