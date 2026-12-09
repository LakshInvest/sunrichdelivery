import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTeamAuth } from "@/lib/team-auth";
import { errorMessage, one, rpc, table } from "@/team/rpc";
import { availableAreas, preferredArea, type Tabs, type WorkArea } from "@/team/policy";

export type Unit = { id: string; name: string; display_name: string | null; code: string; firm_id: string; unit_type: string };
export type SalesIdentity = { isSales: boolean; picked: { id: string; business_name: string; contact_name?: string | null; mobile?: string | null; city?: string | null } | null; raw: Record<string, unknown> };

type WorkspaceValue = {
  ready: boolean;
  error: string | null;
  tabs: Tabs;
  areas: WorkArea[];
  activeArea: WorkArea | null;
  setActiveArea: (area: WorkArea) => void;
  unitIds: string[];
  allPlants: boolean;
  units: Unit[];
  sales: SalesIdentity;
  refresh: () => Promise<void>;
};

const EMPTY_SALES: SalesIdentity = { isSales: false, picked: null, raw: {} };
const Ctx = createContext<WorkspaceValue>({ ready: false, error: null, tabs: {}, areas: [], activeArea: null, setActiveArea: () => {}, unitIds: [], allPlants: false, units: [], sales: EMPTY_SALES, refresh: async () => {} });

function savedArea(userId: string): string | null {
  try { return localStorage.getItem(`sunrich.team.area.${userId}`); } catch { return null; }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { staff } = useTeamAuth();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tabs, setTabs] = useState<Tabs>({});
  const [unitIds, setUnitIds] = useState<string[]>([]);
  const [allPlants, setAllPlants] = useState(false);
  const [units, setUnits] = useState<Unit[]>([]);
  const [sales, setSales] = useState<SalesIdentity>(EMPTY_SALES);
  const [selected, setSelected] = useState<WorkArea | null>(null);

  const load = useCallback(async () => {
    if (!staff) { setReady(true); setTabs({}); setSales(EMPTY_SALES); setUnits([]); setUnitIds([]); setSelected(null); return; }
    setError(null);
    try {
      const [tabsValue, whoami, rolesResult, scopesResult] = await Promise.all([
        rpc<Record<string, unknown>>("my_tabs"),
        rpc<Record<string, unknown>>("sales_whoami"),
        supabase.from("user_roles").select("role:roles(code,plant_scope,is_active,app)").eq("user_id", staff.id),
        supabase.from("user_scopes").select("scope_type,scope_id").eq("user_id", staff.id),
      ]);
      if (rolesResult.error) throw rolesResult.error;
      if (scopesResult.error) throw scopesResult.error;
      const tabMap: Tabs = {};
      for (const [key, value] of Object.entries(tabsValue ?? {})) if (typeof value === "string") tabMap[key] = value;
      setTabs(tabMap);
      const who = whoami ?? {};
      const picked = who["picked"] && typeof who["picked"] === "object" ? who["picked"] as SalesIdentity["picked"] : null;
      setSales({ isSales: who["is_sales"] === true, picked, raw: who });
      const activeRoles = (rolesResult.data ?? []).flatMap((row) => {
        const role = one((row as unknown as { role?: { code: string; plant_scope: string; is_active: boolean; app: string } | { code: string; plant_scope: string; is_active: boolean; app: string }[] }).role);
        return role?.is_active && role.app === "cc" ? [role] : [];
      });
      const unrestricted = activeRoles.some((role) => role.plant_scope === "all");
      const scoped = [...new Set([...(scopesResult.data ?? []).filter((s) => ["unit", "units"].includes(s.scope_type)).map((s) => s.scope_id), ...(staff.unitId ? [staff.unitId] : [])])];
      setAllPlants(unrestricted);
      setUnitIds(scoped);
      let query = table("units").select("id,name,display_name,code,firm_id,unit_type").eq("is_active", true).order("name");
      if (!unrestricted && scoped.length) query = query.in("id", scoped);
      if (!unrestricted && !scoped.length) query = query.limit(0);
      const unitResult = await query;
      if (unitResult.error) throw unitResult.error;
      setUnits((unitResult.data ?? []) as Unit[]);
    } catch (cause) {
      setError(errorMessage(cause));
      setTabs({});
      setUnits([]);
      setUnitIds(staff.unitId ? [staff.unitId] : []);
      setAllPlants(false);
    } finally { setReady(true); }
  }, [staff]);

  useEffect(() => { setReady(false); void load(); }, [load]);

  const areas = useMemo(() => staff ? availableAreas({ roles: staff.roles, permissions: staff.permissions, tabs, isSales: sales.isSales }) : [], [staff, tabs, sales.isSales]);
  useEffect(() => {
    if (!staff) return;
    setSelected((current) => preferredArea(areas, current && areas.includes(current) ? current : savedArea(staff.id)));
  }, [areas, staff]);

  const setActiveArea = useCallback((area: WorkArea) => {
    if (!staff || !areas.includes(area)) return;
    setSelected(area);
    try { localStorage.setItem(`sunrich.team.area.${staff.id}`, area); } catch { /* Selection remains for this session. */ }
  }, [areas, staff]);

  const value = useMemo<WorkspaceValue>(() => ({ ready, error, tabs, areas, activeArea: selected && areas.includes(selected) ? selected : areas[0] ?? null, setActiveArea, unitIds, allPlants, units, sales, refresh: load }), [ready, error, tabs, areas, selected, setActiveArea, unitIds, allPlants, units, sales, load]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspace() { return useContext(Ctx); }

export function useActiveUnit() {
  const { activeArea, units, allPlants } = useWorkspace();
  const { staff } = useTeamAuth();
  const scoped = staff?.unitId ? units.find((unit) => unit.id === staff.unitId) : null;
  return { unit: scoped ?? (units.length === 1 ? units[0] ?? null : null), label: scoped?.display_name ?? scoped?.name ?? (units.length === 1 ? units[0]?.display_name ?? units[0]?.name : allPlants ? "All plants" : null), activeArea };
}
