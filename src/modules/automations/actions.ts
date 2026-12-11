'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireScope } from '@/modules/identity/context';
import type { ActionResult } from '@/modules/properties/actions';
import { automationClient } from './service';
import { assertPlanFeature } from '@/modules/saas/access';
export async function automationAction(_:ActionResult,form:FormData):Promise<ActionResult>{
 const scope=await requireScope();
 try{
  await assertPlanFeature('automation.manage',scope.consortium_id);
  const op=z.enum(['save','run']).parse(form.get('operation'));
  const p=op==='run'?{id:z.uuid().parse(form.get('id'))}:z.object({kind:z.enum(['ADMIN_SUMMARY','DUE_REMINDERS','INCIDENT_FOLLOWUP']),enabled:z.enum(['true','false']).transform(x=>x==='true'),hour:z.coerce.number().int().min(0).max(23),every_days:z.coerce.number().int().min(1).max(31),advance_days:z.coerce.number().int().min(0).max(60),timezone:z.string().min(1).max(80),next_on:z.iso.date()}).parse(Object.fromEntries(form));
  const {error}=await(await automationClient()).rpc('automation_command',{cid:scope.consortium_id,op,p});
  if(error)throw Error('No se pudo guardar. Se requiere administrador con MFA.');
  revalidatePath('/dashboard/configuracion/automatizaciones');
  return {message:op==='run'?'Tarea encolada. Cron la procesará.':'Configuración guardada.'};
 }catch{return {error:'Solicitud inválida o sin autorización MFA.'};}
}
