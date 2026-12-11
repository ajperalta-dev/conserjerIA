import Link from 'next/link';
import {serverClient} from '@/integrations/supabase/server';
import {requirePlanFeature} from '@/modules/saas/access';
export default async function Governance(){
 const scope=await requirePlanFeature('ai.manage');if(scope.role!=='ADMIN')return <p>Acceso administrativo requerido.</p>;
 const db=await serverClient();
 const [policy,operations]=await Promise.all([db.from('ai_policies').select('*').eq('consortium_id',scope.consortium_id).maybeSingle(),db.from('ai_operations').select('feature,model,state,usage,reserved_micro_usd,latency_ms,created_at,error_code,id').eq('consortium_id',scope.consortium_id).order('created_at',{ascending:false}).limit(100)]);
 return <section><Link href="/dashboard/inteligencia-artificial">Copilot</Link><h1>Gobernanza de IA</h1><p>Últimas 100 operaciones autorizadas. Reservas de capacidad en micro-USD; no representan costos facturados ni consumo real del proveedor. Cuotas y políticas se aprovisionan desde la administración segura de Supabase.</p>{policy.error||operations.error?<p>No se pudo consultar gobernanza.</p>:<><h2>Política del consorcio</h2>{policy.data?<pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(policy.data,null,2)}</pre>:<p>Sin política aprovisionada: llamadas externas bloqueadas.</p>}<h2>Operaciones</h2>{!operations.data?.length&&<p>No hay operaciones registradas.</p>}{operations.data?.map(o=><details key={o.id}><summary>{o.created_at} · {o.feature} · {o.model} · {o.state}</summary><p>Traza: {o.id} · Reserva: {o.reserved_micro_usd} micro-USD · latencia: {o.latency_ms??'desconocida'} ms · {o.error_code}</p><pre>{JSON.stringify(o.usage,null,2)}</pre></details>)}</>}</section>;
}
