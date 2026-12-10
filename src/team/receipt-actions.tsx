import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { openExternal } from "@/lib/native";
import { rpc, table, errorMessage } from "@/team/rpc";
import { canModuleWrite } from "@/team/parity-policy";
import { useWorkspace } from "@/team/workspace";
import { TeamButton, TeamError, TeamField, TeamTextarea, useOnlineAction } from "@/team/shell";
export function ReceiptActions({receipt,onSaved}:{receipt:Record<string,unknown>;onSaved:()=>Promise<void>}) {
  const {tabs,permissions}=useWorkspace();const {online,requireOnline}=useOnlineAction();const [collector,setCollector]=useState("");const [reason,setReason]=useState("");const [error,setError]=useState<string|null>(null);const [busy,setBusy]=useState(false);
  useEffect(()=>{const id=receipt["collected_by"];if(typeof id!=="string")return;void table("user_profiles").select("full_name").eq("id",id).maybeSingle().then(({data,error:e})=>{if(e)setError(e.message);else setCollector(String(data?.full_name??""));});},[receipt]);
  const open=async()=>{setBusy(true);try{const {data,error:e}=await supabase.storage.from("operations").createSignedUrl(String(receipt["proof_path"]),300);if(e)throw e;if(data?.signedUrl)await openExternal(data.signedUrl);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  const cancel=async()=>{if(!canModuleWrite(tabs,permissions,"finance","finance:approve")||!requireOnline()||!reason.trim()||busy||receipt["status"]!=="posted"||!window.confirm("Cancel this receipt? Its accounting effects are handled by Command Center."))return;setBusy(true);try{await rpc("cancel_receipt",{p_receipt_id:receipt["id"],p_reason:reason.trim()});await onSaved();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <section className="mt-5 grid gap-3 border-t border-border pt-5">{error&&<TeamError message={error}/>}<p className="break-words text-sm">Collector: {collector||"Not recorded"}</p>{Boolean(receipt["proof_path"])&&<TeamButton variant="outline" disabled={busy} onClick={()=>void open()}>Open receipt proof</TeamButton>}{canModuleWrite(tabs,permissions,"finance","finance:approve")&&receipt["status"]==="posted"&&<><TeamField label="Cancellation reason"><TeamTextarea value={reason} onChange={e=>setReason(e.target.value)}/></TeamField><TeamButton variant="danger" disabled={busy||!online||!reason.trim()} onClick={()=>void cancel()}>Cancel receipt</TeamButton></>}{Boolean(receipt["cancel_reason"])&&<p className="text-sm">{String(receipt["cancel_reason"])}</p>}</section>;
}