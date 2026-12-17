"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireScope } from "@/modules/identity/context";
import { assertPlanFeature } from "@/modules/saas/access";
import { statementDatabase } from "./statement-repository";
import type { ActionResult } from "@/modules/properties/actions";

export async function statementAction(_:ActionResult,form:FormData):Promise<ActionResult> {
 try {
  const scope=await requireScope();
  if(scope.role!=="ADMIN")throw Error("Se requiere administración del consorcio.");
  await assertPlanFeature("accounting.manage",scope.consortium_id);
  const op=z.enum(["create","approve","publish"]).parse(form.get("operation"));
  const month=z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).parse(form.get("month"));
  const target=op==="create"?null:z.uuid().parse(form.get("id"));
  const reason=op==="create"?z.string().trim().min(10).max(2000).parse(form.get("reason")):null;
  const requestKey=op==="create"?z.uuid().parse(form.get("request_key")):null;
  const db=await statementDatabase();
  const {error}=await db.rpc("monthly_statement_command",{cid:scope.consortium_id,period:month+"-01",op,target,reason,request_key:requestKey});
  if(error)throw Error("No se pudo completar. Verificá MFA, estado de la rendición y cambios posteriores en los movimientos.");
  revalidatePath("/dashboard/finanzas/rendicion");
  return {message:"Rendición actualizada.",href:"/dashboard/finanzas/rendicion?mes="+month};
 }catch(error){return {error:error instanceof Error?error.message:"No se pudo registrar la operación."};}
}
