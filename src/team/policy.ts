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

const MANAGERS = new Set(["ADMIN", "DIRECTOR", "MANAGER", "SUPER_ADMIN"]);
const AREA_ORDER: WorkArea[] = ["SALESMAN", "ASM", "SALES", "FINANCE", "ALLOCATION", "DISPATCH", "DELIVERY", "STOCK", "SECURITY", "DRIVER", "LOADER", "DIRECTOR"];

function visible(tabs: Tabs, key: string): boolean {
  const value = tabs[key];
  return value !== undefined && value !== "hidden";
}

function anyPermission(permissions: Set<string>, values: string[]): boolean {
  return values.some((value) => permissions.has(value));
}

export function managerRoles(roles: string[]): boolean {
  return roles.some((role) => MANAGERS.has(role.toUpperCase()));
}

export function availableAreas(input: { roles: string[]; permissions: string[]; tabs: Tabs; isSales?: boolean }): WorkArea[] {
  const roles = new Set(input.roles.map((r) => r.toUpperCase()));
  const permissions = new Set(input.permissions);
  const manager = managerRoles(input.roles);
  const outlet = roles.has("OUTLET");
  const areas = new Set<WorkArea>();
  if (roles.has("SALESMAN")) areas.add("SALESMAN");
  if (roles.has("ASM")) areas.add("ASM");
  if (input.isSales && areas.size === 0) areas.add("SALESMAN");
  if (manager) {
    (["ASM", "SALES", "FINANCE", "ALLOCATION", "DISPATCH", "DELIVERY", "STOCK", "SECURITY", "DIRECTOR"] as WorkArea[]).forEach((area) => areas.add(area));
  }
  if (visible(input.tabs, "sales") || roles.has("SALES") || anyPermission(permissions, ["quotes:view", "quotes:edit"])) areas.add("SALES");
  if (visible(input.tabs, "finance") || roles.has("FINANCE") || roles.has("ACCOUNTS") || anyPermission(permissions, ["finance:view", "finance:create", "finance:edit"])) areas.add("FINANCE");
  if (visible(input.tabs, "allocation") || roles.has("ALLOCATION") || anyPermission(permissions, ["allocation:view", "allocation:create", "allocation:edit"])) areas.add("ALLOCATION");
  if (visible(input.tabs, "dispatch") || visible(input.tabs, "plant-dispatch") || roles.has("DISPATCH") || outlet || anyPermission(permissions, ["dispatch:view", "dispatch:create", "dispatch:edit"])) areas.add("DISPATCH");
  if (visible(input.tabs, "delivery") || roles.has("DELIVERY") || anyPermission(permissions, ["pod:create", "pod:view"])) areas.add("DELIVERY");
  if (visible(input.tabs, "stock") || roles.has("STOCK") || outlet || anyPermission(permissions, ["stock:view", "stock:create", "stock:edit"])) areas.add("STOCK");
  if (roles.has("DRIVER")) areas.add("DRIVER");
  if (roles.has("LOADER")) areas.add("LOADER");
  if (roles.has("SECURITY") || anyPermission(permissions, ["gate:create", "gate:view"])) areas.add("SECURITY");
  if (visible(input.tabs, "dashboard") || roles.has("DIRECTOR") || anyPermission(permissions, ["reports:view"])) areas.add("DIRECTOR");
  return AREA_ORDER.filter((area) => areas.has(area));
}

export function preferredArea(areas: WorkArea[], saved: string | null): WorkArea | null {
  return areas.find((area) => area === saved) ?? areas[0] ?? null;
}

export function canEditArea(area: WorkArea, permissions: string[], roles: string[]): boolean {
  if (managerRoles(roles)) return true;
  const perms = new Set(permissions);
  const requirements: Partial<Record<WorkArea, string[]>> = {
    SALES: ["quotes:edit", "quotes:create"],
    FINANCE: ["finance:edit", "finance:create", "credit:approve"],
    ALLOCATION: ["allocation:edit", "allocation:create"],
    DISPATCH: ["dispatch:edit", "dispatch:create"],
    DELIVERY: ["pod:create", "dispatch:edit"],
    STOCK: ["stock:edit", "stock:create", "stock:work"],
    SECURITY: ["gate:create"],
  };
  const roleAllowed = (area === "SALES" && roles.includes("SALES")) || (area === "FINANCE" && ["FINANCE", "ACCOUNTS"].some((r) => roles.includes(r))) || (area === "ALLOCATION" && roles.includes("ALLOCATION")) || (["DISPATCH", "DELIVERY", "STOCK"].includes(area) && roles.includes(area)) || (area === "SECURITY" && roles.includes("SECURITY"));
  return roleAllowed || (requirements[area] ?? []).some((p) => perms.has(p));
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
