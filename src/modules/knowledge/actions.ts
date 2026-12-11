'use server';
import {z} from 'zod';
import {revalidatePath} from 'next/cache';
import {requireScope} from '@/modules/identity/context';
import {serverClient} from '@/integrations/supabase/server';
import type {ActionResult} from '@/modules/properties/actions';
import {assertPlanFeature} from '@/modules/saas/access';
export async function selectKnowledge(_:ActionResult,form:FormData):Promise<ActionResult>{
 const scope=await requireScope(),db=await serverClient();
 try{
  await assertPlanFeature('ai.manage',scope.consortium_id);
  if(form.get('consent')!=='on')throw Error('Autorizá la indexación y envío a OpenAI.');
  const model=process.env.KNOWLEDGE_EMBEDDING_MODEL;if(!model)throw Error('Configurar modelo de embeddings.');
  const p=z.object({version:z.uuid(),size:z.coerce.number().int().min(500).max(3000),overlap:z.coerce.number().int().min(0).max(300),classification:z.enum(['PRIVATE','RESTRICTED']),active:z.enum(['true','false'])}).parse(Object.fromEntries(form));
  const {error}=await db.rpc('knowledge_enqueue',{cid:scope.consortium_id,vid:p.version,model_name:model,size:p.size,overlap_size:p.overlap,sensitivity:p.classification,active:p.active==='true'});
  if(error)throw Error('Sin autorización MFA, versión antigua o tarea ya activa.');
  revalidatePath('/dashboard/inteligencia-artificial/conocimiento');return {message:p.active==='true'?'Indexación encolada.':'Fuente retirada de las búsquedas.'};
 }catch(e){return {error:e instanceof Error?e.message:'No se pudo configurar la fuente.'};}
}
