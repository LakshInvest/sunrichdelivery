export const ROLE_TABS=["dashboard","sales","finance","allocation","dispatch","stock","delivery","tickets","all_orders","customers","bills","reports","settings"] as const;
export const ROLE_LEVELS=["hidden","view","edit","delete"] as const;
export const ROLE_EXTRAS=["discount","change_rate","cancel_order","cancel_bill","credit_note","adjust_stock","change_status","block_customer","export","approvals","reconcile"] as const;
export type RoleLevel=typeof ROLE_LEVELS[number];
export type AdminRole={id:string;code:string;name:string;name_hi:string|null;name_mr:string|null;description:string|null;is_active:boolean;is_system:boolean;app:"cc"|"team";plant_scope:"all"|"own";tabs:Record<string,RoleLevel>;extras:string[];users:number};
export type RoleForm=Pick<AdminRole,"name"|"name_hi"|"name_mr"|"description"|"is_active"|"plant_scope"|"tabs"|"extras">;
export function rolePayload(form:RoleForm,code="") {
  return {...form,name:form.name.trim(),tabs:Object.fromEntries(ROLE_TABS.map(key=>[key,code==="ADMIN"&&key==="settings"?"delete":form.tabs[key]??"hidden"])),extras:[...new Set(form.extras)],is_active:code==="ADMIN"?true:form.is_active};
}
export function roleCanChange(role:AdminRole|null,superAdmin:boolean,tabs:Record<string,string>,permissions:string[]) {
  return superAdmin&&["edit","delete"].includes(tabs["settings"]??"")&&permissions.some(p=>p==="roles:edit"||p==="settings:edit")&&role?.app!=="team";
}