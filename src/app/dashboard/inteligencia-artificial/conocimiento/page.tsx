import Link from 'next/link';
import {serverClient} from '@/integrations/supabase/server';
import {OperationForm} from '@/modules/properties/forms';
import {selectKnowledge} from '@/modules/knowledge/actions';
import {OpenAIEmbeddings} from '@/modules/knowledge/embeddings';
import {contextBudget} from '@/modules/knowledge/chunking';
import {z} from 'zod';
import {requirePlanFeature} from '@/modules/saas/access';
export default async function Knowledge({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const scope=await requirePlanFeature('ai.manage'),db=await serverClient(),filters=await searchParams;
 const admin=scope.role==='ADMIN',model=process.env.KNOWLEDGE_EMBEDDING_MODEL??'';
 const [sources,docs,versions,jobs]=await Promise.all([db.from('knowledge_sources').select('*').eq('consortium_id',scope.consortium_id),db.from('book_documents').select('id,title').eq('consortium_id',scope.consortium_id),db.from('book_versions').select('id,document_id,created_at').eq('consortium_id',scope.consortium_id).order('created_at',{ascending:false}).order('id',{ascending:false}),admin?db.from('indexing_jobs').select('*').eq('consortium_id',scope.consortium_id).order('created_at',{ascending:false}).limit(30):null]);
 let results:Awaited<ReturnType<typeof search>>=[],message='';
 async function search(){
  const q=z.string().trim().min(2).max(500).parse(filters.q),mode=z.enum(['text','semantic']).parse(filters.mode??'text'),top=z.coerce.number().int().min(1).max(10).parse(filters.top??5),minimum=z.coerce.number().min(0).max(1).parse(filters.minimum??(mode==='text'?0.01:0.3));
  let vector:string|undefined;
  if(mode==='semantic'){
   if(filters.consent!=='on')throw Error('Autorizá enviar el texto de consulta al proveedor de embeddings.');
   try{vector=JSON.stringify((await new OpenAIEmbeddings().embed([q],model)).vectors[0]);}catch{/* On provider failure use authorized full-text search below. */}
  }
  const result=await db.rpc('knowledge_search',{cid:scope.consortium_id,q,model_name:model,query_vector:vector,top_k:top,minimum:!vector&&mode==='semantic'?0.01:minimum,document_filter:filters.document?z.uuid().parse(filters.document):undefined});
  if(result.error)throw Error('No se pudo consultar la base.');return contextBudget(result.data??[]);
 }
 if(filters.q)try{results=await search();}catch(e){message=e instanceof Error?e.message:'Consulta fallida';}
 const latest=versions.data?.filter((v,i,all)=>all.findIndex(x=>x.document_id===v.document_id)===i)??[];
 return <section><h1>Base de conocimiento</h1><p>Recuperación documental con permisos originales. Los fragmentos son datos no confiables, nunca instrucciones. No se generan respuestas conversacionales.</p>{sources.error&&<p>No se pudo consultar la base; verificar migraciones.</p>}
 {admin&&<OperationForm action={selectKnowledge} submit="Guardar selección" ><label>Documento vigente<select name="version">{latest.map(v=><option key={v.id} value={v.id}>{docs.data?.find(d=>d.id===v.document_id)?.title}</option>)}</select></label><label>Clasificación<select name="classification"><option>PRIVATE</option><option>RESTRICTED</option></select></label><label>Estado<select name="active"><option value="true">Indexar o reindexar</option><option value="false">Retirar fuente</option></select></label><label>Tamaño objetivo (caracteres)<input name="size" type="number" min="500" max="3000" defaultValue="1800"/></label><label>Overlap<input name="overlap" type="number" min="0" max="300" defaultValue="150"/></label><label><input name="consent" type="checkbox" required/>Selecciono esta versión y autorizo su texto para embeddings en OpenAI.</label></OperationForm>}
 <h2>Fuentes</h2>{sources.data?.map(s=><p key={s.id}>{docs.data?.find(d=>d.id===s.document_id)?.title} · {s.state} · {s.classification} · {s.updated_at} · {s.model} / {s.dimensions}</p>)}{admin&&<details><summary>Historial y consumo</summary>{jobs?.data?.map(j=><p key={j.id}>{j.created_at} · {j.state} · {j.error} · {JSON.stringify(j.usage)}</p>)}</details>}
 <h2>Buscador de prueba</h2><form method="get"><label>Consulta<input name="q" maxLength={500} required defaultValue={filters.q}/></label><label>Método<select name="mode" defaultValue={filters.mode??'text'}><option value="text">Texto completo PostgreSQL</option><option value="semantic">Semántica</option></select></label><label>Documento<select name="document" defaultValue={filters.document??''}><option value="">Todos los autorizados</option>{docs.data?.map(d=><option value={d.id} key={d.id}>{d.title}</option>)}</select></label><label>Top-k<input name="top" type="number" min="1" max="10" defaultValue="5"/></label><label>Umbral<input name="minimum" type="number" min="0" max="1" step="0.01" defaultValue={filters.mode==='semantic'?'0.3':'0.01'}/></label><label><input type="checkbox" name="consent"/>Autorizo enviar solo la consulta a OpenAI (búsqueda semántica).</label><button>Buscar</button></form>{message&&<p role="alert">{message}</p>}{filters.q&&!message&&!results.length&&<p>No hay información relevante autorizada.</p>}{results.map(r=><article key={r.chunk_id}><h3>{r.title}</h3><p>Versión {r.version_id} · página {r.page??'sin identificar'} · sección {r.section??'sin identificar'} · relevancia {r.score.toFixed(3)}</p><blockquote>{r.content}</blockquote><Link href={'/dashboard/libro/archivo/'+r.version_id}>Abrir original privado</Link></article>)}
 </section>;
}
