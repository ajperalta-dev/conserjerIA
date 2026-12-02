'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
import {replySchema,draftRoutes,tableSchema,seriesSchema} from './schema';
import {z} from 'zod';
import {HistoryChart} from '@/modules/finance/history-chart';
import type {Reply} from './schema';
type Result={reply:Reply;evidence:{id:string;label:string;href:string}[];table:z.infer<typeof tableSchema>|null;series:z.infer<typeof seriesSchema>};
export function CopilotChat({initial=[],conversation}:{initial?:{question:string;answer:unknown}[];conversation?:string}){
 const [turns,setTurns]=useState(initial),[question,setQuestion]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[cid,setCid]=useState(conversation),[draft,setDraft]=useState(''),[draftRoute,setDraftRoute]=useState(''),[consent,setConsent]=useState(false);const pending=useRef<AbortController|null>(null);
 async function send(event:React.FormEvent){event.preventDefault();setError('');setBusy(true);const controller=new AbortController();pending.current=controller;
  try{
   const conversationId=cid??crypto.randomUUID();setCid(conversationId);
   const response=await fetch('/api/copilot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,conversation_id:conversationId,request_id:crypto.randomUUID(),consent}),signal:controller.signal});const data=await response.json();if(!response.ok)throw Error(data.error??'Respuesta no disponible');replySchema.parse(data.reply);setTurns(t=>[...t,{question,answer:data}]);setQuestion('');
  }catch(e){setError(controller.signal.aborted?'Generación cancelada.':e instanceof Error?e.message:'Error de conexión.');}finally{setBusy(false);pending.current=null;}
 }
 function result(value:unknown):Result|null{if(!value||typeof value!=='object')return null;const parsed=z.object({reply:replySchema,evidence:z.array(z.object({id:z.string(),label:z.string().max(300),href:z.string().regex(/^\/dashboard\/[a-zA-Z0-9_/?=-]*$/)})).max(10),table:tableSchema.nullable().optional(),series:seriesSchema.optional()}).safeParse(value);return parsed.success?{...parsed.data,table:parsed.data.table??null,series:parsed.data.series??[]}:null;}
 return <section aria-label="ConserjerIA Copilot"><h2>ConserjerIA Copilot</h2><button disabled={busy} onClick={()=>{setCid(undefined);setTurns([]);setError('');setDraft('');}}>Nueva conversación</button><div aria-live="polite">{turns.map((t,i)=>{const r=result(t.answer);return <article key={i}><h3>Vos</h3><p style={{whiteSpace:'pre-wrap'}}>{t.question}</p>{r&&<><h3>Copilot</h3><p style={{whiteSpace:'pre-wrap'}}>{r.reply.answer}</p>{r.evidence?.map(e=>/^\/dashboard\//.test(e.href)&&<p key={e.id}><Link href={e.href}>{e.label}</Link></p>)}{r.table&&<table><caption>{r.table.caption}</caption><thead><tr>{r.table.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{r.table.rows.map((row,j)=><tr key={j}>{row.map((cell,k)=><td key={k}>{cell}</td>)}</tr>)}</tbody></table>}{r.series.length>0&&<HistoryChart series={r.series.map(p=>({period:p.period,cents:BigInt(p.cents)}))}/>}{r.reply.draft&&<button onClick={()=>{setDraft(r.reply.draft!.title+'\n\n'+r.reply.draft!.body);setDraftRoute(draftRoutes[r.reply.draft!.kind]);}}>Revisar borrador</button>}</>}</article>;})}</div>
 <form onSubmit={send}><label>Consulta<textarea value={question} onChange={e=>setQuestion(e.target.value)} maxLength={2000} required disabled={busy}/></label><label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required/>Autorizo enviar mi consulta y datos/documentos autorizados relevantes a OpenAI.</label><button disabled={busy||!consent}>{busy?'Consultando…':'Enviar'}</button>{busy&&<button type="button" onClick={()=>pending.current?.abort()}>Cancelar generación</button>}</form>{error&&<p role="alert">{error}</p>}
 {draft&&<section><h3>Borrador para revisión</h3><label>Texto editable<textarea rows={10} value={draft} onChange={e=>setDraft(e.target.value)}/></label><p>Este texto no ejecuta acciones. Revisalo y completá la aprobación en el módulo correspondiente.</p><button onClick={()=>navigator.clipboard.writeText(draft).catch(()=>setError('No se pudo copiar. Seleccioná el texto manualmente.'))}>Copiar borrador revisado</button><Link href={draftRoute}>Abrir módulo para alta y aprobación</Link></section>}
 <p>Ejemplos: ¿Qué reparaciones siguen pendientes? ¿Qué dice el reglamento sobre mascotas? ¿Qué servicios vencen esta semana? Las estimaciones requieren revisión.</p>
 </section>;
}
