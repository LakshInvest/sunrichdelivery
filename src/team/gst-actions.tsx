import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, rpc } from "@/team/rpc";
import { gstActions } from "@/team/gst-policy";
import { TeamButton, TeamError, TeamField, TeamSelect, TeamTextarea, useOnlineAction } from "@/team/shell";
export function GstActions({bill,onSaved}:{bill:Record<string,unknown>;onSaved:()=>Promise<void>}){
  const {online,requireOnline}=useOnlineAction();const [rights,setRights]=useState({create:false,approve:false});const [busy,setBusy]=useState(false);const [error,setError]=useState<string|null>(null);const [cancel,setCancel]=useState(false);const [code,setCode]=useState("1");const [remark,setRemark]=useState("");
  useEffect(()=>{void Promise.all([rpc<boolean>("gst_can_act",{p_action:"create"}),rpc<boolean>("gst_can_act",{p_action:"approve"})]).then(([create,approve])=>setRights({create:create===true,approve:approve===true})).catch((e)=>setError(errorMessage(e)));},[]);
  const actions=gstActions(bill,rights);
  const save=async(action:"einv_generate"|"ewb_generate"|"einv_cancel")=>{
    if(!requireOnline()||busy||!(action==="einv_generate"?actions.generate:action==="ewb_generate"?actions.eway:actions.cancel)||(action==="einv_cancel"&&!remark.trim()))return;
    if(!window.confirm(action==="einv_cancel"?"Cancel this GST document?":"Generate the GST document using the configured service? Live mode creates a real document."))return;
    setBusy(true);setError(null);try{const {data,error:e}=await supabase.functions.invoke("gst-docs",{body:{action,invoice_id:bill["id"],...(action==="ewb_generate"?{distance:0}:{}),...(action==="einv_cancel"?{cancel_reason:code,cancel_remark:remark.trim()}: {})}});if(e)throw e;if(!data?.ok)throw new Error(String(data?.error||"GST service did not complete the action."));await onSaved();toast.success("GST document saved");setCancel(false);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}
  };
  return <section className="mt-5 grid gap-3 border-t border-border pt-5">{error&&<TeamError message={error}/>}<div className="flex flex-wrap gap-3">{actions.generate&&<TeamButton disabled={!online||busy} onClick={()=>void save("einv_generate")}>Generate e-invoice</TeamButton>}{actions.eway&&<TeamButton variant="outline" disabled={!online||busy} onClick={()=>void save("ewb_generate")}>Generate e-way bill</TeamButton>}{actions.cancel&&<TeamButton variant="outline" disabled={!online||busy} onClick={()=>setCancel((old)=>!old)}>Cancel e-invoice</TeamButton>}</div>{cancel&&actions.cancel&&<><TeamField label="Cancellation reason"><TeamSelect value={code} onChange={(e)=>setCode(e.target.value)}><option value="1">Duplicate</option><option value="2">Data entry mistake</option><option value="3">Order cancelled</option><option value="4">Other</option></TeamSelect></TeamField><TeamField label="Remarks"><TeamTextarea value={remark} onChange={(e)=>setRemark(e.target.value)}/></TeamField><TeamButton variant="danger" disabled={!online||busy||!remark.trim()} onClick={()=>void save("einv_cancel")}>Confirm cancellation</TeamButton></>}</section>;
}