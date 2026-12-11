import Link from 'next/link';
import { automationClient,type Rule,type Run } from '@/modules/automations/service';
import { automationAction } from '@/modules/automations/actions';
import { OperationForm } from '@/modules/properties/forms';
import { requirePlanFeature } from '@/modules/saas/access';
export default async function Automations(){
 const scope=await requirePlanFeature('automation.manage');
 if(scope.role!=='ADMIN')return <p>Acceso exclusivo de administración.</p>;
 const db=await automationClient();
 const [rules,runs]=await Promise.all([db.from('automation_rules').select('*').eq('consortium_id',scope.consortium_id).order('next_at',{ascending:true}).limit(100),db.from('automation_runs').select('*').eq('consortium_id',scope.consortium_id).order('scheduled_at',{ascending:false}).limit(100)]);
 if(rules.error||runs.error)return <p>Automatizaciones no disponibles. Aplicar la migración del módulo.</p>;
 const rs=rules.data as Rule[],js=runs.data as Run[];
 return <section><h1>Automatizaciones</h1><p>Notificaciones internas para administradores. Zona horaria explícita por regla. Historial: últimas 100 ejecuciones.</p><Link href="/dashboard/mantenimiento">Ver notificaciones operativas</Link>
 <p>Activas: {rs.filter(x=>x.enabled).length} · Exitosas: {js.filter(x=>x.state==='SUCCEEDED').length} · Fallidas: {js.filter(x=>x.state==='FAILED').length} · En cola: {js.filter(x=>x.state==='PENDING').length}</p>
 <OperationForm action={automationAction} hidden={{operation:'save'}}><label>Tipo<select name="kind"><option value="ADMIN_SUMMARY">Resumen de mantenimiento</option><option value="DUE_REMINDERS">Facturas pendientes y vencimientos</option><option value="INCIDENT_FOLLOWUP">Seguimiento de incidencias</option></select></label><label>Estado<select name="enabled"><option value="false">Desactivada</option><option value="true">Activada</option></select></label><label>Primera fecha<input name="next_on" type="date" required/></label><label>Hora<input name="hour" type="number" min="0" max="23" defaultValue="9" required/></label><label>Cada días<input name="every_days" type="number" min="1" max="31" defaultValue="1" required/></label><label>Anticipación en días<input name="advance_days" type="number" min="0" max="60" defaultValue="7" required/></label><label>Zona horaria<input name="timezone" defaultValue="America/Argentina/Mendoza" required/></label></OperationForm>
 <h2>Programación</h2>{rs.length===0&&<p>No hay reglas configuradas.</p>}{rs.map(r=><article key={r.id}><h3>{r.kind}</h3><p>{r.enabled?'Activa':'Desactivada'} · Próxima: {r.next_at} · Última: {r.last_at??'Sin ejecuciones'}</p><OperationForm action={automationAction} hidden={{operation:'run',id:r.id}} submit="Encolar ejecución" disabled={!r.enabled}/></article>)}
 <h2>Historial</h2>{js.map(j=><p key={j.id}>{j.scheduled_at} · {j.state} · Intentos: {j.attempts} {j.error_code&&'· Error '+j.error_code}</p>)}
 <h2>Integraciones pendientes</h2><p>Borradores financieros, intereses, débitos, conciliación y rendiciones automáticas requieren adaptadores de los servicios financieros. No se ejecutan desde este módulo. Los recordatorios de mantenimiento y la publicación de comunicaciones conservan sus Cron existentes.</p>
 </section>;
}
