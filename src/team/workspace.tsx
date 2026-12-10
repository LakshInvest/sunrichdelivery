import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useTeamAuth } from "@/lib/team-auth";
import { errorMessage, one, rpc, table } from "@/team/rpc";
import { availableAreas, canWorkArea, mayOpenTeamPath, preferredArea, type Tabs, type WorkArea } from "@/team/policy";

export type Unit = { id: string; name: string; display_name: string | null; code: string; firm_id: string; unit_type: string };
export type SalesIdentity = { isSales: boolean; picked: { id: string; business_name: string; contact_name?: string | null; mobile?: string | null; city?: string | null } | null; raw: Record<string, unknown> };
type Role = { code: string; name: string; plant_scope: string; is_active: boolean; app: string };
type WorkspaceValue = { ready: boolean; error: string | null; tabs: Tabs; areas: WorkArea[]; activeArea: WorkArea | null; setActiveArea: (area: WorkArea) => void; unitIds: string[]; allPlants: boolean; units: Unit[]; sales: SalesIdentity; permissions: string[]; roles: string[]; canWork: (area: WorkArea) => boolean; refresh: () => Promise<void> };
const EMPTY_SALES: SalesIdentity = { isSales: false, picked: null, raw: {} };
const Ctx = createContext<WorkspaceValue>({ ready: false, error: null, tabs: {}, areas: [], activeArea: null, setActiveArea: () => {}, unitIds: [], allPlants: false, units: [], sales: EMPTY_SALES, permissions: [], roles: [], canWork: () => false, refresh: async () => {} });
function savedArea(userId: string): string | null { try { return localStorage.getItem(`sunrich.team.area.${userId}`); } catch { return null; } }

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { staff, ready: authReady, error: authError, refresh: refreshAuth } = useTeamAuth();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tabs, setTabs] = useState<Tabs>({});
  const [permissions, setPermissions] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [unitIds, setUnitIds] = useState<string[]>([]);
  const [allPlants, setAllPlants] = useState(false);
  const [units, setUnits] = useState<Unit[]>([]);
  const [sales, setSales] = useState<SalesIdentity>(EMPTY_SALES);
  const [selected, setSelected] = useState<WorkArea | null>(null);
  const request = useRef(0);
  const load = useCallback(async () => {
    const ticket = ++request.current;
    if (!staff) { setReady(true); setTabs({}); setRoles([]); setPermissions([]); setSales(EMPTY_SALES); setUnits([]); setUnitIds([]); setAllPlants(false); setSelected(null); return; }
    setError(null);
    try {
      const [tabsValue, pairs, rolesResult, scopesResult] = await Promise.all([
        rpc<Record<string, unknown>>("my_tabs"),
        rpc<{ module: string; action: string }[]>("my_permissions"),
        supabase.from("user_roles").select("role:roles(code,name,plant_scope,is_active,app)").eq("user_id", staff.id),
        supabase.from("user_scopes").select("scope_type,scope_id").eq("user_id", staff.id),
      ]);
      if (rolesResult.error) throw rolesResult.error;
      if (scopesResult.error) throw scopesResult.error;
      const activeRoles = (rolesResult.data ?? []).flatMap((row) => {
        const role = one((row as unknown as { role: Role | Role[] | null }).role);
        return role?.is_active && ["cc", "team"].includes(role.app) ? [role] : [];
      });
      const codes = activeRoles.map((role) => role.code.toUpperCase());
      const tabMap: Tabs = {};
      for (const [key, value] of Object.entries(tabsValue ?? {})) if (typeof value === "string") tabMap[key] = value;
      // sales_whoami is sales-specific: an office user's workspace must not depend on it.
      const who = codes.some((code) => code === "SALESMAN" || code === "ASM") ? await rpc<Record<string, unknown>>("sales_whoami") : {};
      const picked = who["picked"] && typeof who["picked"] === "object" ? who["picked"] as SalesIdentity["picked"] : null;
      const unrestricted = activeRoles.some((role) => role.app === "cc" && role.plant_scope === "all");
      const scoped = [...new Set([...(scopesResult.data ?? []).filter((s) => ["unit", "units"].includes(s.scope_type)).map((s) => s.scope_id), ...(staff.unitId ? [staff.unitId] : [])])];
      let query = table("units").select("id,name,display_name,code,firm_id,unit_type").eq("is_active", true).order("name").limit(200);
      if (!unrestricted && scoped.length) query = query.in("id", scoped);
      if (!unrestricted && !scoped.length) query = query.limit(0);
      const unitResult = await query;
      if (unitResult.error) throw unitResult.error;
      if (ticket !== request.current) return;
      setTabs(tabMap); setRoles(codes); setPermissions(pairs.map((p) => `${p.module}:${p.action}`));
      setSales({ isSales: codes.includes("SALESMAN") || codes.includes("ASM"), picked, raw: who });
      setAllPlants(unrestricted); setUnitIds(scoped); setUnits((unitResult.data ?? []) as Unit[]);
    } catch (cause) {
      if (ticket !== request.current) return;
      setError(errorMessage(cause)); setTabs({}); setRoles([]); setPermissions([]); setSales(EMPTY_SALES); setUnits([]); setUnitIds([]); setAllPlants(false);
    } finally { if (ticket === request.current) setReady(true); }
  }, [staff]);
  useEffect(() => { setReady(false); setSelected(null); void load(); return () => { request.current += 1; }; }, [load]);
  const areas = useMemo(() => availableAreas({ roles, permissions, tabs }), [roles, permissions, tabs]);
  useEffect(() => { if (staff) setSelected((current) => preferredArea(areas, current ?? savedArea(staff.id))); }, [areas, staff]);
  const activeArea = selected && areas.includes(selected) ? selected : areas[0] ?? null;
  const setActiveArea = useCallback((area: WorkArea) => { if (!staff || !areas.includes(area)) return; setSelected(area); try { localStorage.setItem(`sunrich.team.area.${staff.id}`, area); } catch {} }, [areas, staff]);
  const canWork = useCallback((area: WorkArea) => areas.includes(area) && canWorkArea(area, tabs, permissions), [areas, tabs, permissions]);
  const value = useMemo<WorkspaceValue>(() => ({ ready, error, tabs, areas, activeArea, setActiveArea, unitIds, allPlants, units, sales, permissions, roles, canWork, refresh: load }), [ready, error, tabs, areas, activeArea, setActiveArea, unitIds, allPlants, units, sales, permissions, roles, canWork, load]);
  const protectedPage = staff && path !== "/login";
  return <Ctx.Provider value={value}>{authError && path !== "/login" ? <div className="account-page p-6"><p role="alert" className="text-destructive">{authError}</p><button className="mt-4 min-h-12 text-primary" onClick={() => void refreshAuth()}>Retry</button></div> : protectedPage && !ready ? <div className="grid h-dvh place-items-center bg-background text-primary" role="status">Loading Sunrich Team…</div> : protectedPage && error ? <div className="account-page p-6"><p role="alert" className="text-destructive">{error}</p><button className="mt-4 min-h-12 text-primary" onClick={() => void load()}>Retry</button></div> : protectedPage && !mayOpenTeamPath(path, activeArea, areas, tabs) ? <div className="account-page p-6"><h1 className="font-display text-xl font-bold">No access</h1><a href="/" className="mt-4 block min-h-12 text-primary">Home</a></div> : <div key={authReady && staff ? `${staff.id}-${activeArea}` : "public"} className="contents">{children}</div>}</Ctx.Provider>;
}
export function useWorkspace() { return useContext(Ctx); }
export function useActiveUnit() {
  const { activeArea, units, allPlants, sales } = useWorkspace();
  const { staff } = useTeamAuth();
  const scoped = staff?.unitId ? units.find((unit) => unit.id === staff.unitId) : null;
  const single = scoped ?? (units.length === 1 ? units[0] ?? null : null);
  const territory = sales.raw["territory_name"] ?? sales.raw["area_name"];
  return { unit: single, label: single?.display_name ?? single?.name ?? (typeof territory === "string" ? territory : allPlants ? "All plants" : units.length ? units.map((unit) => unit.display_name || unit.name).join(" · ") : null), activeArea };
}
