import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { openExternal } from "@/lib/native";
import { Checkbox } from "@/components/ui/checkbox";
import { visible } from "@/team/policy";
import { useWorkspace } from "@/team/workspace";
import { asRows, errorMessage, rpc, table } from "@/team/rpc";
import { canModuleWrite, customerPayload } from "@/team/parity-policy";
import { TeamButton, TeamEmpty, TeamError, TeamField, TeamInput, TeamSelect, TeamShell, TeamSkeleton, TeamTextarea, useOnlineAction } from "@/team/shell";
type Row = Record<string, unknown>;
const FIELDS = [["business_name","Business name"],["contact_name","Contact name"],["mobile","Mobile"],["email","Email"],["address_line1","Address"],["address_line2","Address line 2"],["landmark","Landmark"],["city","City"],["state","State"],["pincode","Pincode"],["gstin","GSTIN"]] as const;
export function CustomerWorkPage({ customerId, action = "edit" }: { customerId?: string; action?: string }) {
  const { tabs, permissions } = useWorkspace(); const {online,requireOnline}=useOnlineAction(); const navigate=useNavigate();
  const create = !customerId; const allowed=canModuleWrite(tabs,permissions,"customers",`customers:${create ? "create" : "edit"}`);
  const [record,setRecord]=useState<Row|null>(null); const [form,setForm]=useState<Record<string,string>>({}); const [types,setTypes]=useState<Row[]>([]); const [type,setType]=useState("");
  const [people,setPeople]=useState<Row[]>([]); const [selected,setSelected]=useState<string[]>([]); const [documents,setDocuments]=useState<Row[]>([]); const [docTypes,setDocTypes]=useState<Row[]>([]);
  const [docType,setDocType]=useState(""); const [file,setFile]=useState<File|null>(null); const [docNumber,setDocNumber]=useState(""); const [reason,setReason]=useState("");
  const [error,setError]=useState<string|null>(null); const [busy,setBusy]=useState(false); const [loaded,setLoaded]=useState(false);
  const load=useCallback(async()=>{
    try {
      if(create){const result=await table("customer_types").select("id,code,name").eq("is_active",true).order("sort_order").limit(100);if(result.error)throw result.error;setTypes(asRows(result.data));}
      else if(customerId){
        const result=await table("customers").select("*").eq("id",customerId).maybeSingle();if(result.error)throw result.error;if(!result.data)throw new Error("Customer not available to your account.");
        setRecord(result.data);setForm(Object.fromEntries(FIELDS.map(([key])=>[key,String(result.data[key]??"")])));
        if(action==="assignment"){
          const [staff,assigned]=await Promise.all([rpc("cc_list_salesmen"),table("customer_salesmen").select("salesman_user_id").eq("customer_id",customerId)]);if(assigned.error)throw assigned.error;setPeople(asRows(staff));setSelected(asRows<Row>(assigned.data).map((row)=>String(row["salesman_user_id"])));
        }
        if(action==="documents"){
          const [docs,dt]=await Promise.all([table("customer_documents").select("*,type:document_types(name,code)").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(200),table("document_types").select("id,code,name,accepts_image,accepts_pdf,has_number").eq("is_active",true).order("sort_order").limit(100)]);if(docs.error||dt.error)throw docs.error??dt.error;setDocuments(asRows(docs.data));setDocTypes(asRows(dt.data));
        }
      }
      setError(null);
    }catch(e){setError(errorMessage(e));}finally{setLoaded(true);}
  },[create,customerId,action]);
  useEffect(()=>{void load();},[load]);
  const save=async(decision?:"approve"|"reject")=>{
    if(!allowed||!requireOnline()||busy)return;setBusy(true);setError(null);
    try{
      if(create){
        if(!type)throw new Error("Choose a customer type.");const payload=customerPayload(form);const args:Row={p_customer_type_code:type,p_contact_name:payload.contact_name,p_mobile:payload.mobile,p_address_line1:payload.address_line1};for(const [key,value]of Object.entries(payload))if(value&&!['contact_name','mobile','address_line1'].includes(key))args[`p_${key}`]=value;
        await rpc("admin_create_customer",args);
      }else if(customerId){
        if(action==="assignment")await rpc("cc_set_customer_salesmen",{p_customer_id:customerId,p_user_ids:[...new Set(selected)]});
        else if(action==="approval"){
          if(record?.["status"]!=="pending_approval")throw new Error("This customer is no longer pending approval.");
          if(decision==="reject"&&!reason.trim())throw new Error("A rejection reason is required.");
          if(decision==="approve")await rpc("approve_customer",{p_customer_id:customerId});else if(decision==="reject")await rpc("reject_customer",{p_customer_id:customerId,p_reason:reason.trim()});else return;
        }else if(action==="documents"){
          const dt=docTypes.find((row)=>row["code"]===docType);if(!file||!dt)throw new Error("Choose a document type and file.");
          if(file.size>5*1024*1024)throw new Error("Choose a file smaller than 5 MB.");
          if(!((file.type.startsWith("image/")&&dt["accepts_image"])||(file.type==="application/pdf"&&dt["accepts_pdf"])))throw new Error("This document type does not accept that file.");
          const path=`${customerId}/${docType}-${Date.now()}.${file.name.split(".").pop()||"bin"}`;
          const up=await supabase.storage.from("customer-docs").upload(path,file,{upsert:false});if(up.error)throw up.error;
          await rpc("admin_add_customer_document",{p_customer_id:customerId,p_document_type_code:docType,p_file_path:path,p_file_name:file.name,p_mime_type:file.type,p_file_size:file.size,...(docNumber.trim()?{p_doc_number:docNumber.trim()}: {})});
        }else{const result=await table("customers").update(customerPayload(form)).eq("id",customerId).select("id").maybeSingle();if(result.error)throw result.error;if(!result.data)throw new Error("Customer was not saved. Check your access and retry.");}
      }
      toast.success("Saved");await navigate({to:"/customers"});
    }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
  };
  const title=create?"Create customer":action==="assignment"?"Customer assignment":action==="approval"?"Customer approval":action==="documents"?"Customer documents":"Edit customer";
  return <TeamShell title={title} back active="work" footer={allowed&&loaded&&action!=="approval"&&<TeamButton className="w-full" disabled={busy||!online||(action==="documents"&&(!file||!docType))} onClick={()=>void save()}>{busy?"Saving…":"Save"}</TeamButton>}>{error&&<TeamError message={error} onRetry={()=>void load()}/>} {!loaded?<TeamSkeleton/>:<><p className="mb-4 font-semibold">{String(record?.["business_name"]||record?.["contact_name"]||"")}</p>{!allowed&&action!=="documents"?<TeamEmpty title="No access to this action"/>:action==="assignment"?<div className="grid gap-2">{people.map((row)=><label key={String(row["user_id"])} className="team-card flex min-h-12 items-center gap-3 p-3"><Checkbox checked={selected.includes(String(row["user_id"]))} onCheckedChange={(checked)=>setSelected((old)=>checked?[...old,String(row["user_id"])]:old.filter((id)=>id!==row["user_id"]))}/><span>{String(row["full_name"])}</span></label>)}</div>:action==="approval"?<div className="grid gap-3"><p>Status: {String(record?.["status"])}</p>{record?.["status"]==="pending_approval"&&<><TeamField label="Rejection reason"><TeamTextarea value={reason} onChange={(e)=>setReason(e.target.value)}/></TeamField><div className="grid grid-cols-2 gap-3"><TeamButton variant="danger" disabled={busy||!online||!reason.trim()} onClick={()=>void save("reject")}>Reject</TeamButton><TeamButton disabled={busy||!online} onClick={()=>void save("approve")}>Approve</TeamButton></div></>}</div>:action==="documents"?<><div className="grid gap-3">{documents.map((row)=><article className="team-card p-4" key={String(row["id"])}><strong>{String(row["file_name"]||"Document")}</strong><p className="mt-1 text-sm">{String(row["status"])} · {String(row["doc_number"]||"")}</p><TeamButton variant="outline" className="mt-3" onClick={()=>void supabase.storage.from("customer-docs").createSignedUrl(String(row["file_path"]),300).then(async({data,error:e})=>{if(e)setError(e.message);else if(data?.signedUrl)await openExternal(data.signedUrl);})}>Open document</TeamButton></article>)}</div>{allowed&&<div className="mt-5 grid gap-3"><TeamField label="Document type"><TeamSelect value={docType} onChange={(e)=>setDocType(e.target.value)}><option value="">Choose type</option>{docTypes.map((row)=><option key={String(row["id"])} value={String(row["code"])}>{String(row["name"])}</option>)}</TeamSelect></TeamField><TeamField label="Document number" optional><TeamInput value={docNumber} onChange={(e)=>setDocNumber(e.target.value)}/></TeamField><TeamField label="File"><TeamInput type="file" accept="image/*,application/pdf" onChange={(e)=>setFile(e.target.files?.[0]??null)}/></TeamField></div>}</>:<div className="grid gap-3 md:grid-cols-2">{create&&<TeamField label="Customer type"><TeamSelect value={type} onChange={(e)=>setType(e.target.value)}><option value="">Choose type</option>{types.map((row)=><option value={String(row["code"])} key={String(row["id"])}>{String(row["name"])}</option>)}</TeamSelect></TeamField>}{FIELDS.map(([key,label])=><TeamField key={key} label={label}><TeamInput value={form[key]??""} onChange={(e)=>setForm((old)=>({...old,[key]:e.target.value}))}/></TeamField>)}</div>}</>}</TeamShell>;
}
export function CustomerActions({ customerId }: { customerId:string }) {
  const {tabs,permissions}=useWorkspace();const allowed=canModuleWrite(tabs,permissions,"customers","customers:edit");
  if (!visible(tabs, "customers")) return null;
  return <div className="my-4 grid grid-cols-2 gap-2">{(allowed?["edit","assignment","approval","documents"]:["documents"]).map((action)=><Link key={action} to="/customer-work/$customerId/$action" params={{customerId,action}} className="flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-3 text-sm font-semibold text-primary">{action==="edit"?"Edit customer":action==="assignment"?"Assignment":action==="approval"?"Approval":"Documents"}</Link>)}</div>;
}