import Link from 'next/link';
import {z} from 'zod';
import {serverClient} from '@/integrations/supabase/server';
import {CopilotChat} from '@/modules/copilot/chat';
import {reminderHorizon} from '@/modules/copilot/context';
import {requirePlanFeature} from '@/modules/saas/access';
export default async function AI({searchParams}:{searchParams:Promise<{conversation?:string}>}){
 const scope=await requirePlanFeature('ai.manage'),db=await serverClient(),query=await searchParams;
 const conversation=query.conversation?z.uuid().parse(query.conversation):undefined;
 const turns=await db.from('copilot_turns').select('conversation_id,question,answer,created_at,state').eq('consortium_id',scope.consortium_id).eq('user_id',scope.userId).order('created_at',{ascending:false}).limit(50);
 const initial=(turns.data??[]).filter(t=>t.conversation_id===conversation&&t.state==='COMPLETED').reverse();
 const pending=await db.from('maintenance_tickets').select('id,title,state').eq('consortium_id',scope.consortium_id).in('state',['OPEN','IN_PROGRESS','WAITING_APPROVAL']).limit(3);
 const through=reminderHorizon();
 const expiring=await db.from('book_documents').select('id,title,expires_on').eq('consortium_id',scope.consortium_id).not('expires_on','is',null).lte('expires_on',through).order('expires_on').limit(3);
 const bills=['ADMIN','ACCOUNTANT'].includes(scope.role)?await db.from('supplier_bills').select('id,concept,due_on').eq('consortium_id',scope.consortium_id).not('state','in','(PAID,CANCELLED)').lte('due_on',through).order('due_on').limit(3):null;
 return <section><h1>Inteligencia artificial</h1><Link href="/dashboard/inteligencia-artificial/conocimiento">Base de conocimiento</Link><details><summary>Historial de conversaciones</summary>{[...new Set(turns.data?.map(t=>t.conversation_id))].map(id=><p key={id}><Link href={'?conversation='+id}>{turns.data?.find(t=>t.conversation_id===id)?.question.slice(0,80)}</Link></p>)}</details><aside><h2>Sugerencias con evidencia</h2>{pending.data?.map(t=><p key={t.id}>Incidencia {t.state}: {t.title} · <Link href="/dashboard/mantenimiento">Revisar incidencias</Link></p>)}{expiring.data?.map(d=><p key={d.id}>Documento con vencimiento {d.expires_on}: <Link href={"/dashboard/libro/"+d.id}>{d.title}</Link></p>)}{bills?.data?.map(b=><p key={b.id}>Factura pendiente {b.concept} · vence {b.due_on} · <Link href="/dashboard/servicios-y-pagos">Revisar obligación {b.id}</Link></p>)}</aside><CopilotChat key={scope.consortium_id+(conversation??'new')} initial={initial} conversation={conversation}/></section>;
}

export const metadata = { title: "Inteligencia artificial · ConserjerIA" };
