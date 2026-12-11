import {z} from 'zod';
import {serverClient} from '@/integrations/supabase/server';
import {requireScope} from '@/modules/identity/context';
import {converse,CopilotFailure} from '@/modules/copilot/conversation';
import {assertPlanFeature} from '@/modules/saas/access';
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return new Response(null,{status:403});
 const db=await serverClient();if(!(await db.auth.getUser()).data.user)return new Response(null,{status:401});
 const scope=await requireScope();let id:string|undefined;
 try{
  await assertPlanFeature('ai.manage',scope.consortium_id);
  if(Number(request.headers.get('content-length')??0)>10000)throw Error('Solicitud demasiado extensa.');
  const p=z.object({question:z.string().trim().min(1).max(2000),conversation_id:z.uuid(),request_id:z.uuid(),consent:z.literal(true)}).strict().parse(await request.json());
  const previous=await db.from('copilot_turns').select('question,answer,created_at').eq('consortium_id',scope.consortium_id).eq('user_id',scope.userId).eq('conversation_id',p.conversation_id).eq('state','COMPLETED').order('created_at',{ascending:false}).limit(6);if(previous.error)throw Error('No se pudo consultar la conversación.');
  const created=await db.from('copilot_turns').insert({id:p.request_id,consortium_id:scope.consortium_id,user_id:scope.userId,conversation_id:p.conversation_id,audience_role:scope.role,question:p.question}).select('id').single();if(created.error)throw Error('Solicitud repetida o sin autorización.');id=created.data.id;
  const result=await converse(p.question,(previous.data??[]).reverse().map(t=>({question:t.question,answer:(t.answer as {reply?:unknown})?.reply??null})),AbortSignal.any([request.signal,AbortSignal.timeout(60000)]));
  const current=await requireScope();if(current.role!==scope.role||current.userId!==scope.userId||current.consortium_id!==scope.consortium_id)throw Error('Cambió la autorización durante la consulta.');
  const saved=await db.from('copilot_turns').update({answer:result,document_ids:result.document_ids,usage:result.usage,state:'COMPLETED'}).eq('id',id).eq('user_id',scope.userId).eq('consortium_id',scope.consortium_id).select('id').single();if(saved.error)throw Error('No se pudo guardar la respuesta o cambió el permiso documental.');
  return Response.json(result,{headers:{'Cache-Control':'private, no-store'}});
 }catch(e){if(id)await db.from('copilot_turns').update({state:request.signal.aborted?'CANCELLED':'FAILED',usage:e instanceof CopilotFailure?e.usage:null}).eq('id',id).eq('user_id',scope.userId).eq('consortium_id',scope.consortium_id);return Response.json({error:e instanceof Error?e.message:'No se pudo generar la respuesta.'},{status:400});}
}
