import { useState } from "react";
import { downloadWorkbook, downloadTablePdf, type ExportColumn } from "@/team/exports";
import { TeamButton, TeamError } from "@/team/shell";
import { errorMessage } from "@/team/rpc";
export function ExportControls({name,title,rows,allowed,columns,scope="Current page"}:{name:string;title:string;rows:Record<string,unknown>[];allowed:boolean;columns?:ExportColumn[];scope?:string}) {
  const [error,setError]=useState<string|null>(null);const [busy,setBusy]=useState(false);
  const selected=columns??[...new Set(rows.flatMap(r=>Object.keys(r)))].map(key=>({key,label:key}));
  const run=async(pdf:boolean)=>{if(!allowed||busy||!rows.length)return;setBusy(true);try{if(pdf)await downloadTablePdf(name,title,rows,selected,scope);else await downloadWorkbook(name,[{title,rows,columns:selected}]);setError(null);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <div className="my-4">{error&&<TeamError message={error}/>}<div className="flex flex-wrap gap-3"><TeamButton variant="outline" disabled={!allowed||busy||!rows.length} onClick={()=>void run(false)}>Excel · {scope.toLowerCase()}</TeamButton><TeamButton variant="outline" disabled={!allowed||busy||!rows.length} onClick={()=>void run(true)}>PDF · {scope.toLowerCase()}</TeamButton></div></div>;
}