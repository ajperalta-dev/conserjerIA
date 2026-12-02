import 'server-only';
import {createHash} from 'node:crypto';
import {paymentService} from '@/modules/payments/service';
import {extractText} from '@/modules/document-ai/extract';
import {extractionSchema} from '@/modules/document-ai/schema';
import {chunkText} from './chunking';
import {OpenAIEmbeddings} from './embeddings';
export async function indexNext(){
 if(process.env.KNOWLEDGE_INDEXING_ENABLED!=='true')return {disabled:true};
 const db=paymentService();
 const {data,error}=await db.rpc('knowledge_claim');if(error)throw Error('No se pudo reclamar cola');if(!data)return {idle:true};
 const {job,source}=data as unknown as {job:{id:string;token:string};source:{id:string;created_by:string;consortium_id:string;version_id:string;document_id:string;model:string;chunk_size:number;overlap:number}};
 let usage={tokens:0,model:source.model,latency_ms:0};const start=Date.now();
 try{
  const v=await db.from('book_versions').select('*').eq('id',source.version_id).eq('consortium_id',source.consortium_id).single();if(!v.data)throw Error('Versión ausente');
  const file=await db.storage.from('building-book').download(v.data.path);if(file.error)throw Error('Lectura fallida');
  let text=await extractText(new Uint8Array(await file.data.arrayBuffer()),v.data.mime);
  if(!text){
   const approved=await db.from('document_extractions').select('approved_data').eq('consortium_id',source.consortium_id).eq('version_id',source.version_id).eq('state','APPROVED').order('created_at',{ascending:false}).limit(1).maybeSingle();
   const result=extractionSchema.parse(approved.data?.approved_data);
   // Only previously reviewed evidence; never invent a full transcription from extracted fields.
   text=result.fields.filter(f=>f.evidence).map(f=>(f.page?'[Página '+f.page+'] ':'')+f.evidence).join('\n\n');
  }
  if(!text?.trim())throw Error('Requiere texto o evidencia OCR aprobada');
  const chunks=chunkText(text,source.chunk_size,source.overlap).map(c=>({...c,hash:createHash('sha256').update(c.content).digest('hex')}));
  const prior=await db.from('document_chunks').select('hash,embedding,model').eq('consortium_id',source.consortium_id).eq('model',source.model).limit(1000);if(prior.error)throw Error('Caché no disponible');
  const cache=new Map((prior.data??[]).map(c=>[c.hash,String(c.embedding)]));
  const fresh=[...new Map(chunks.filter(c=>!cache.has(c.hash)).map(c=>[c.hash,c])).values()];
  if(fresh.length){const embedded=await new OpenAIEmbeddings().embed(fresh.map(c=>c.content),source.model,{consortium_id:source.consortium_id,userId:source.created_by});usage.tokens=embedded.tokens;usage.model=embedded.model;fresh.forEach((c,i)=>cache.set(c.hash,JSON.stringify(embedded.vectors[i])));}
  usage={...usage,latency_ms:Date.now()-start};
  const finished=await db.rpc('knowledge_finish',{jid:job.id,claim:job.token,parts:chunks.map(c=>({...c,embedding:cache.get(c.hash)!})),consumption:{...usage,chunk_count:chunks.length,reused_chunks:chunks.length-fresh.length}});if(finished.error)throw Error('No se pudo confirmar indexación');return {indexed:true,chunks:chunks.length};
 }catch{
  await db.rpc('knowledge_finish',{jid:job.id,claim:job.token,parts:[],consumption:{...usage,latency_ms:Date.now()-start},failed:true});return {failed:true};
 }
}
