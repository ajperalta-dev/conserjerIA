import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverClient } from '@/integrations/supabase/server';
import { requireScope } from '@/modules/identity/context';
import { OperationForm } from '@/modules/properties/forms';
import { documentAIAction } from '@/modules/document-ai/actions';
import { documentKinds,extractionSchema } from '@/modules/document-ai/schema';
import { z } from 'zod';
export default async function DocumentIntelligence({params}:{params:Promise<{id:string}>}){
 const scope=await requireScope(),db=await serverClient(),id=z.uuid().parse((await params).id);
 if(scope.role!=='ADMIN')notFound();
 const {data:v}=await db.from('book_versions').select('*').eq('id',id).eq('consortium_id',scope.consortium_id).single();if(!v)notFound();
 const {data:rows,error}=await db.from('document_extractions').select('*').eq('version_id',id).eq('consortium_id',scope.consortium_id).order('created_at',{ascending:false}).limit(20);
 return <section><Link href={'/dashboard/libro/'+v.document_id}>Volver al documento</Link><h1>Procesamiento documental con IA</h1><p>{v.file_name}</p><a href={'/dashboard/libro/archivo/'+v.id} target="_blank" rel="noreferrer">Ver documento original privado</a><p>PDF: hasta cinco páginas y 5 MB. PNG/JPG: 5 MB. Para documentos extensos, cargá solo las páginas necesarias como una versión independiente. Revisá y minimizá datos personales antes del envío.</p>
 <OperationForm action={documentAIAction} hidden={{operation:'process',version_id:id}} submit="Procesar con IA"><label>Tipo<select name="kind">{documentKinds.map(k=><option key={k}>{k}</option>)}</select></label><label><input name="consent" type="checkbox" required/>Autorizo enviar esta versión a OpenAI para extracción.</label><label><input type="checkbox" name="reprocess"/>Reprocesar explícitamente (puede generar consumo adicional).</label></OperationForm>
 <p>La carga y edición manual siguen disponibles. Las referencias provienen del modelo y requieren contrastarlas con el original; no son probabilidades de exactitud.</p>
 {error&&<p>No se pudo consultar el historial.</p>}{rows?.map(r=><article key={r.id}><h2>{r.state}</h2><p>{r.created_at} · {r.kind}</p>{r.error&&<p role="alert">{r.error}</p>}<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(r.checks,null,2)}</pre><details><summary>Consumo y costo estimado</summary><pre>{JSON.stringify(r.usage,null,2)}</pre></details>{r.state==='REVIEW'&&<><OperationForm action={documentAIAction} hidden={{operation:'approve',id:r.id,kind:r.kind}} submit="Aprobar borrador documental">{extractionSchema.parse(r.result).fields.map(f=><label key={f.name}>{f.name}<textarea name={"field_"+f.name} rows={2} defaultValue={f.value??""}/><small>Página {f.page??"sin identificar"} · {f.evidence??"Sin evidencia"}</small></label>)}<label><input name="reviewed" type="checkbox" required/>Contrasté los datos y advertencias con el original.</label></OperationForm><OperationForm action={documentAIAction} hidden={{operation:'reject',id:r.id,kind:r.kind}} submit="Rechazar"/></>}{r.state==='APPROVED'&&<><p>Borrador aprobado; no genera factura ni obligación automáticamente.</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(r.approved_data,null,2)}</pre></>}</article>)}
 </section>;
}
