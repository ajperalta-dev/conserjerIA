import Link from "next/link";
import { type Workspace } from "@/modules/properties/repository";
import { currentDate } from "@/modules/properties/fields";
import { money } from "@/modules/finance/engine";
import { unitBalances, ticketLabels, proofLabels } from "./model";
import "./resident.css";
async function sectionData<T>(load: () => Promise<T>): Promise<T | null> {
 try { return await load(); } catch { return null; }
}

async function Balance({ ws }: { ws: Workspace }) {
 const result=await sectionData(()=>Promise.all([ws.read("account_entries"),ws.read("unit_charges"),ws.read("units"),ws.client.rpc("collection_charge_balances",{cid:ws.scope.consortium_id})]));
 if(!result || result[3].error)return <SectionError title="Mi saldo" href="/dashboard/expensas"/>;
 const [entries,charges,units,paid]=result;
  const today=currentDate();
  const summary=unitBalances(entries.map(row=>({unit_id:String(row.unit_id),kind:String(row.kind),amount_cents:String(row.amount_cents),effective_on:String(row.effective_on)})),today);
  const next=charges.filter(row=>String(row.due_on)>=today && BigInt(String(row.amount_cents))>BigInt((paid.data??[]).find(item=>item.charge_id===row.id)?.paid_cents??"0")).sort((a,b)=>String(a.due_on).localeCompare(String(b.due_on)))[0];
  return <section className="resident-balance"><h2>Mi saldo pendiente</h2><strong>{money(summary.debt)}</strong>{summary.credit>0n&&<p>Saldo a favor en tus unidades {money(summary.credit)}</p>}
   <p>{next?"Próximo vencimiento · "+String(next.due_on):"Sin próximos vencimientos pendientes"}</p>
   <div className="resident-actions"><Link className="primary" href="/dashboard/cobranzas">Pagar o cargar comprobante</Link><Link href="/dashboard/expensas">Ver mis expensas</Link></div>
   <details><summary>Saldo por unidad</summary>{units.map(unit=><p key={unit.id}>{String(unit.name)} · {money(summary.balances.get(String(unit.id))??0n)}</p>)}</details>
  </section>;

}
function SectionError({title,href}:{title:string;href:string}) {
 return <section className="resident-card"><h2>{title}</h2><p role="status">No pudimos cargar esta sección.</p><Link href={href}>Volver a consultar</Link></section>;
}
async function Proofs({ ws }: { ws: Workspace }) {
 const result=await sectionData(()=>Promise.all([ws.read("payment_proofs")]));
 if(!result)return <SectionError title="Mis comprobantes" href="/dashboard/cobranzas"/>;
 const [proofs]=result;
  return <section className="resident-card"><h2>Mis comprobantes</h2>{proofs.length?proofs.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,3).map(proof=><article key={proof.id}><Link href={"/dashboard/cobranzas/comprobante/"+proof.id}>{String(proof.reference)} · {money(String(proof.amount_cents))}</Link><p>{proofLabels[String(proof.state)]??"Estado pendiente de consulta"}</p></article>):<p>Todavía no cargaste comprobantes.</p>}

   <Link href="/dashboard/cobranzas">Ver pagos y recibos</Link><p className="muted">La administración revisa el comprobante antes de registrar el pago.</p></section>;

}
async function Community({ ws }: { ws: Workspace }) {
 const result=await sectionData(()=>Promise.all([ws.read("announcements"),ws.read("reservations"),ws.read("common_areas")]));
 if(!result)return <SectionError title="Avisos y reservas" href="/dashboard/comunidad"/>;
 const [messages,reservations,areas]=result;
  const upcoming=reservations.filter(row=>row.user_id===ws.scope.userId && row.state!=="CANCELLED" && String(row.ends_at)>new Date().toISOString()).sort((a,b)=>String(a.starts_at).localeCompare(String(b.starts_at)));
  return <><section className="resident-card"><h2>Avisos del edificio</h2>{messages.length?messages.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,3).map(message=><article key={message.id}><Link href={"/dashboard/comunidad/aviso/"+message.id}>{String(message.title)}</Link></article>):<p>No hay avisos publicados para tu cuenta.</p>}<Link href="/dashboard/comunidad/avisos">Ver todos los avisos</Link></section>
   <section className="resident-card"><h2>Mis reservas</h2>{upcoming.length?upcoming.slice(0,3).map(reservation=><article key={reservation.id}><p>{String(areas.find(area=>area.id===reservation.area_id)?.name??"Espacio común")}</p><p>{new Date(String(reservation.starts_at)).toLocaleString("es-AR",{timeZone:"America/Argentina/Mendoza",dateStyle:"short",timeStyle:"short"})}</p><p>{reservation.state==="APPROVED"?"Confirmada":"Pendiente de aprobación"}</p></article>):<p>No tenés próximas reservas.</p>}<Link className="outline" href="/dashboard/comunidad/reservas">Reservar un espacio</Link></section></>;

}
async function Tickets({ ws }: { ws: Workspace }) {
 const result=await sectionData(()=>ws.read("maintenance_tickets"));
 if(!result)return <SectionError title="Mis incidencias" href="/dashboard/residente/incidencia"/>;
 const tickets=result.filter(row=>row.reporter_id===ws.scope.userId).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
  return <section className="resident-card"><h2>Mis incidencias</h2>{tickets.length?tickets.slice(0,3).map(ticket=><article key={ticket.id}><Link href={"/dashboard/mantenimiento/incidencia/"+ticket.id}>{String(ticket.title)}</Link><p>{ticketLabels[String(ticket.state)]??"Estado pendiente de consulta"}</p></article>):<p>No reportaste incidencias todavía.</p>}<Link className="outline" href="/dashboard/residente/incidencia">Reportar con foto</Link></section>;

}
export function ResidentHome({ws,units,docs,contact}:{ws:Workspace;units:{id:string;name:string}[];docs:{id:string;title:string}[];contact?:string}) {
 return <div className="resident-home"><header><h1>Mi edificio</h1><p>{ws.scope.consortiumName}</p></header>
  <Balance ws={ws}/>
  <div className="resident-grid"><Proofs ws={ws}/><Community ws={ws}/><Tickets ws={ws}/>
   <section className="resident-card"><h2>Mi unidad</h2>{units.length?units.map(unit=><Link key={unit.id} href={"/dashboard/propiedades/unidades/"+unit.id}>{unit.name}</Link>):<p>La administración todavía no vinculó tu unidad.</p>}</section>
   <section className="resident-card"><h2>Documentos</h2>{docs.length?docs.slice(0,3).map(doc=><Link key={doc.id} href={"/dashboard/libro/"+doc.id}>{doc.title}</Link>):<p>No hay documentos compartidos con tu cuenta.</p>}<Link href="/dashboard/libro">Abrir documentación</Link>{ws.scope.role==="OWNER"&&<Link href="/dashboard/finanzas/rendicion">Rendiciones publicadas</Link>}</section>
   <section className="resident-card"><h2>Tu administración</h2><p style={{whiteSpace:"pre-wrap"}}>{contact||"Todavía no hay un contacto publicado."}</p></section>
  </div>
 </div>;
}
