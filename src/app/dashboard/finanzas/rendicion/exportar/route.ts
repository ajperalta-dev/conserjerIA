import { type NextRequest } from "next/server";
import { z } from "zod";
import { propertyWorkspace } from "@/modules/properties/repository";
import { textPdf } from "@/modules/finance/pdf";
import { readStatements } from "@/modules/finance/statement-repository";
import { safeCsv, stateLabels, statementRows } from "@/modules/finance/statements";

export async function GET(request:NextRequest) {
 const month=request.nextUrl.searchParams.get("mes");
 const id=z.uuid().safeParse(request.nextUrl.searchParams.get("id"));
 const format=request.nextUrl.searchParams.get("formato")??"pdf";
 if(!month||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!id.success||!["pdf","csv"].includes(format))return new Response(null,{status:400});
 const ws=await propertyWorkspace();
 let statements;
 try {statements=await readStatements(ws.scope.consortium_id,month,id.data);}
 catch{return new Response("No se pudo generar el archivo.",{status:503,headers:{"Cache-Control":"private, no-store"}});}
 const statement=statements[0];
 if(!statement)return new Response(null,{status:404});
 const rows=statementRows(statement);
 const heading=[["Rendición mensual",statement.snapshot.consortium,month],["Versión",String(statement.version),stateLabels[statement.state]],["Fundamento",statement.reason]];
 const headers={"Cache-Control":"private, no-store","Content-Disposition":`attachment; filename="rendicion-${month}-v${statement.version}.${format}"`};
 if(format==="csv")return new Response(safeCsv([...heading,...rows]),{headers:{...headers,"Content-Type":"text/csv; charset=utf-8"}});
 return new Response(textPdf([...heading,...rows].map(row=>row.join(" | "))) as BodyInit,{headers:{...headers,"Content-Type":"application/pdf"}});
}
