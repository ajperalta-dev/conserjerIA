'use server';
import { createHash,randomUUID } from 'node:crypto';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { serverClient } from '@/integrations/supabase/server';
import { requireScope } from '@/modules/identity/context';
import type { ActionResult } from '@/modules/properties/actions';
import type { Json } from '@/types/database';
import { assertPlanFeature } from '@/modules/saas/access';
import { documentKinds,validateExtraction,extractionSchema } from './schema';
import { OpenAIProvider } from './provider';
import { extractText } from './extract';
type Command=(name:'document_ai_command',args:{cid:string;op:string;p:Json})=>PromiseLike<{data:Json|null;error:unknown}>;
export async function documentAIAction(_:ActionResult,form:FormData):Promise<ActionResult>{
 const scope=await requireScope(),db=await serverClient();
 const rpc=db.rpc.bind(db) as unknown as Command;
 let claimed:string|undefined,usage:Json=null;
 try{
  await assertPlanFeature('ai.manage',scope.consortium_id);
  const {data:auth}=await db.auth.getClaims();if(scope.role!=='ADMIN'||auth?.claims.aal!=='aal2')throw Error('Requiere administrador con MFA.');
  const op=z.enum(['process','approve','reject']).parse(form.get('operation'));
  const kind=z.enum(documentKinds).parse(form.get('kind'));
  async function command(op:string,p:Json){const result=await rpc('document_ai_command',{cid:scope.consortium_id,op,p});if(result.error)throw Error('No se pudo persistir el procesamiento.');return result.data as {id:string;claimed:boolean};}
  if(op!=='process'){
   const id=z.uuid().parse(form.get('id'));
   let checked:null|ReturnType<typeof validateExtraction>=null;
   if(op==='approve'){
    const stored=await db.from('document_extractions').select('result').eq('id',id).eq('consortium_id',scope.consortium_id).single();
    if(stored.error)throw Error('Extracción no autorizada.');
    const revised=extractionSchema.parse(stored.data.result);
    revised.fields=revised.fields.map(f=>({...f,value:String(form.get('field_'+f.name)??'').trim()||null}));
    checked=validateExtraction(revised,kind);
   }
   if(checked&&checked.checks.length&&form.get('reviewed')!=='on')throw Error('Revisá y aceptá las advertencias.');
   await command(op,{id,data:checked?.data??null});revalidatePath('/dashboard/libro');return {message:op==='approve'?'Borrador documental aprobado. No genera obligaciones financieras.':'Extracción rechazada.'};
  }
  if(form.get('consent')!=='on')throw Error('Autorizá el envío de esta versión a OpenAI.');
  if(!process.env.OPENAI_API_KEY)throw Error('IA no configurada; usá la carga manual.');
  const version=z.uuid().parse(form.get('version_id'));
  const {data:v}=await db.from('book_versions').select('*').eq('id',version).eq('consortium_id',scope.consortium_id).single();
  if(!v)throw Error('Documento no autorizado.');if(v.size_bytes>5*1024*1024)throw Error('Límite IA: 5 MB.');
  const access=await db.rpc('book_access',{target:v.id,purpose:'vista'});if(access.error)throw Error('Sin permiso documental.');
  const file=await db.storage.from('building-book').download(v.path);if(file.error)throw Error('No se pudo leer el documento privado.');
  const bytes=new Uint8Array(await file.data.arrayBuffer()),hash=createHash('sha256').update(bytes).digest('hex');
  const text=await extractText(bytes,v.mime);
  const schemaKey='v1:'+kind+(form.get('reprocess')==='on'?':explicit:'+randomUUID():'');
  const claim=await command('claim',{version_id:version,file_hash:hash,schema_key:schemaKey,kind});
  if(!claim.claimed){
   const cached=await db.from('document_extractions').select('version_id').eq('id',claim.id).eq('consortium_id',scope.consortium_id).single();
   return {message:'Archivo ya procesado o en curso. Se reutiliza su historial.',href:cached.data?'/dashboard/libro/ia/'+cached.data.version_id:undefined};
  }
  claimed=claim.id;
  const result=await new OpenAIProvider().extract({kind,...(text&&!['plano','mensura'].includes(kind)?{text}:{image:{mime:v.mime,base64:Buffer.from(bytes).toString('base64')}})});
  usage={model:result.model,input_tokens:result.inputTokens,output_tokens:result.outputTokens,latency_ms:result.latencyMs,estimated_usd:result.estimatedUsd};
  const checked=validateExtraction(result.output,kind);
  await command('finish',{id:claimed,result:checked.data,checks:checked.checks,usage});
  revalidatePath('/dashboard/libro');return {message:'Extracción disponible para revisión humana.'};
 }catch(error){
  if(claimed)await rpc('document_ai_command',{cid:scope.consortium_id,op:'fail',p:{id:claimed,usage}});
  return {error:error instanceof Error?error.message:'Error de procesamiento.'};
 }
}
