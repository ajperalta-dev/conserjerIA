import 'server-only';
import {requireScope} from '../identity/context';
import {serverClient} from '../../integrations/supabase/server';
import {money} from '../finance/engine';
import {aging,project,scenario} from '../finance/intelligence';
import {financialArgs,documentArgs,operationalArgs} from './schema';
import {contextBudget} from '../knowledge/chunking';
import {OpenAIEmbeddings} from '../knowledge/embeddings';
import type {Database} from '../../types/database';
const amount=(value:number|null)=>{if(value===null||!Number.isSafeInteger(value))throw Error('Importe inválido');return BigInt(value);};
export type Evidence={id:string;label:string;href:string;document_id?:string};
export async function executeTool(name:string,args:unknown){
 const scope=await requireScope(),db=await serverClient(),cid=scope.consortium_id;
 if(name==='documents'){
  const {query}=documentArgs.parse(args);
  const model=process.env.KNOWLEDGE_EMBEDDING_MODEL??'';
  let embedded:Awaited<ReturnType<OpenAIEmbeddings['embed']>>|null=null;
  if(model&&process.env.OPENAI_API_KEY)try{embedded=await new OpenAIEmbeddings().embed([query],model);}catch{/* Authorized FTS remains available without the external provider. */}
  const r=await db.rpc('knowledge_search',{cid,q:query,model_name:model,query_vector:embedded?JSON.stringify(embedded.vectors[0]):undefined,minimum:embedded?0.3:0.01,top_k:5});
  if(r.error)throw Error('Recuperación no disponible');
  const rows=contextBudget(r.data??[],6000);
  return {data:rows.map(r=>({reference:r.chunk_id,text:r.content,page:r.page,section:r.section})),embedding_tokens:embedded?.tokens??0,evidence:rows.map(r=>({id:r.chunk_id,label:r.title+' · página '+(r.page??'sin identificar'),href:'/dashboard/libro/archivo/'+r.version_id,document_id:r.document_id}))};
 }
 if(name==='financial'){
  const p=financialArgs.parse(args);if(p.from>p.to)throw Error('Período inválido');
  if(!['ADMIN','ACCOUNTANT'].includes(scope.role)){
   if(p.kind!=='expensas'&&p.kind!=='saldos')return {data:{unavailable:'Sin permiso para finanzas administrativas; solo expensas propias.'},evidence:[]};
   const own=await db.from('unit_charges').select('id,unit_id,amount_cents,due_on').eq('consortium_id',cid).gte('due_on',p.from).lte('due_on',p.to).order('due_on').limit(20);if(own.error)throw Error('No se pudieron consultar las obligaciones autorizadas');
   return {data:{charges:own.data?.map(c=>({...c,amount:money(c.amount_cents)})),note:'Obligaciones autorizadas, máximo 20. No representa saldo actualizado tras pagos.'},evidence:[{id:'my-charges',label:'Expensas de unidades autorizadas',href:'/dashboard/expensas'}]};
  }
  if(p.kind==='gastos'||p.kind==='proyeccion'||p.kind==='simulacion'){
   const r=await db.from('supplier_bills').select('id,concept,period,amount_cents,supplier_id,category_id,state').eq('consortium_id',cid).gte('period',p.from).lte('period',p.to).neq('state','CANCELLED').order('period').limit(201);if(r.error||!r.data||r.data.length>200)throw Error('Acotá el período: límite 200 facturas.');
   const cats=await db.from('supplier_categories').select('id,name').eq('consortium_id',cid);if(cats.error)throw Error('Categorías no disponibles');
   const rows=r.data.filter(r=>(!p.supplier_id||r.supplier_id===p.supplier_id)&&(!p.category||cats.data?.find(c=>c.id===r.category_id)?.name.toLocaleLowerCase('es-AR').includes(p.category.toLocaleLowerCase('es-AR'))));
   const months=new Map<string,bigint>();for(const b of rows){const m=b.period.slice(0,7);months.set(m,(months.get(m)??0n)+amount(b.amount_cents));}
   const historical=[...months].map(([period,cents])=>({period,cents}));
   const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Mendoza'}).format(new Date());
   const forecast=project(historical.filter(m=>m.period<today.slice(0,7)));
   const simulation=p.kind==='simulacion'&&p.change_bps!==null?scenario(rows.reduce((n,r)=>n+amount(r.amount_cents),0n),p.change_bps,10000,0n,0):null;
   return {data:{basis:'Facturas registradas, incluidas pendientes de aprobación; no egresos bancarios.',from:p.from,to:p.to,total:money(rows.reduce((n,r)=>n+amount(r.amount_cents),0n)),count:rows.length,monthly:historical.map(x=>({period:x.period,amount:money(x.cents),cents:x.cents.toString()})),projection:forecast?{amount:money(forecast.cents),model:forecast.model,mae:money(forecast.metrics.mae)}:'Sin nueve meses consecutivos cerrados',simulation:simulation?{expenses:money(simulation.expenses),basis:'Cambio sobre total filtrado, no sobre un mes ni sobre coeficientes individuales.'}:null},evidence:[{id:'financial-bills',label:'Facturas del consorcio · '+p.from+' a '+p.to,href:'/dashboard/servicios-y-pagos'}]};
  }
  if(p.kind==='saldos'){
   const r=await db.from('account_entries').select('kind,amount_cents,due_on,effective_on,unit_id').eq('consortium_id',cid).lte('effective_on',p.to).limit(501);if(r.error||!r.data||r.data.length>500)throw Error('Historial supera límite de 500 movimientos; consultar reporte completo.');
   const result=aging(r.data.map(e=>({kind:e.kind,amount:BigInt(e.amount_cents),due:e.due_on,date:e.effective_on,unit:e.unit_id})),p.to);
   return {data:{method:result.method,as_of:p.to,aging:result.buckets.map(money),unallocated_credit:money(result.credit),liquidity:'No disponible: faltan saldos conciliados completos.'},evidence:[{id:'financial-balance',label:'Cuenta corriente agregada',href:'/dashboard/expensas'}]};
  }
  if(p.kind==='presupuestos'){
   const r=await db.from('budgets').select('id,name,starts_on,months,basis,status').eq('consortium_id',cid).gte('starts_on',p.from).lte('starts_on',p.to).limit(20);if(r.error)throw Error('Presupuestos no disponibles');return {data:r.data,evidence:[{id:'budgets',label:'Presupuestos: borradores y periodicidad declarada',href:'/dashboard/expensas'}]};
  }
  const r=await db.from('settlements').select('id,period,due_on,state').eq('consortium_id',cid).gte('period',p.from).lte('period',p.to).limit(20);if(r.error)throw Error('Liquidaciones no disponibles');return {data:r.data,evidence:[{id:'settlements',label:'Liquidaciones registradas',href:'/dashboard/expensas'}]};
 }
 if(name==='operations'){
  const {kind}=operationalArgs.parse(args);
  if(kind==='calendario'){
   const [events,assemblies,reservations]=await Promise.all([
    db.from('community_calendar_events').select('id,title,starts_at,ends_at').eq('consortium_id',cid).order('starts_at',{ascending:false}).limit(10),
    db.from('assemblies').select('id,title,starts_at,state').eq('consortium_id',cid).order('starts_at',{ascending:false}).limit(10),
    db.from('reservations').select('id,starts_at,ends_at,state').eq('consortium_id',cid).order('starts_at',{ascending:false}).limit(10),
   ]);
   if(events.error||assemblies.error||reservations.error)throw Error('Calendario no disponible');
   return {data:{events:events.data,assemblies:assemblies.data,reservations:reservations.data,note:'Últimos diez registros por categoría autorizados por RLS; no es disponibilidad completa ni incluye reservas privadas ajenas.'},evidence:[{id:'calendar',label:'Calendario comunitario autorizado',href:'/dashboard/comunidad/calendario'}]};
  }
  const admin=['ADMIN','ACCOUNTANT'].includes(scope.role);
  if(['proveedores','automatizaciones','vencimientos'].includes(kind)&&!admin)return {data:{unavailable:'Sin permiso administrativo para esta consulta'},evidence:[]};
  const registry={incidencias:['maintenance_tickets','id,title,state','/dashboard/mantenimiento'],activos:['assets','id,name,state,location','/dashboard/mantenimiento'],mantenimiento:['maintenance_plans','id,title,next_due_on,active','/dashboard/mantenimiento'],ordenes:['work_orders','id,state','/dashboard/mantenimiento'],proveedores:['suppliers','id,name','/dashboard/proveedores'],reservas:['reservations','id,starts_at,ends_at,state','/dashboard/comunidad/reservas'],asambleas:['assemblies','id,title,starts_at,state','/dashboard/comunidad/asambleas'],avisos:['announcements','id,title,publish_at,state','/dashboard/comunidad/avisos'],automatizaciones:['automation_rules','id,kind,enabled,next_at','/dashboard/configuracion/automatizaciones'],vencimientos:['service_accounts','id,name,next_due_on','/dashboard/servicios-y-pagos']} as const;
  const [table,columns,href]=registry[kind];
  type Reader={from(t:keyof Database['public']['Tables']):{select(c:string):{eq(k:string,v:string):{limit(n:number):PromiseLike<{data:unknown;error:unknown}>}}}};
  const r=await(db as unknown as Reader).from(table).select(columns).eq('consortium_id',cid).limit(20);if(r.error)throw Error('Consulta operativa no disponible');
  return {data:{rows:r.data,limit:20,note:'Muestra limitada a registros autorizados, no un total.'},evidence:[{id:'operations-'+kind,label:'Registros autorizados: '+kind,href}]};
 }
 throw Error('Herramienta prohibida');
}
