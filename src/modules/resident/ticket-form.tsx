"use client";
import { useActionState } from "react";
import Link from "next/link";
import { operationAction } from "@/modules/operations/actions";

export function ResidentTicket() {
 const [state, create, pending]=useActionState(operationAction,{});
 const ticketId=state.href?.split("/").at(-1);
 const [photo, upload, uploading]=useActionState(operationAction,{});
 return ticketId ? <section className="property-section">
  <h2>Incidencia registrada</h2><p>Podés adjuntar una foto para ayudar a la administración.</p>
  <form action={upload} className="property-form"><input type="hidden" name="operation" value="file"/><input type="hidden" name="ticket_id" value={ticketId}/>
   <label>Foto PNG o JPG, hasta 10 MB<input type="file" name="file" accept="image/png,image/jpeg" capture="environment" required/></label>
   <button className="primary" disabled={uploading}>{uploading?"Cargando…":"Adjuntar foto privada"}</button>
   {photo.error&&<p role="alert">{photo.error}</p>}{photo.message&&<p role="status">Foto adjuntada.</p>}
  </form>
  <Link href={state.href!}>Consultar evolución de mi incidencia</Link>
 </section> : <form action={create} className="property-form">
  <input type="hidden" name="operation" value="ticket"/>
  <label>¿Qué pasó?<input name="title" required maxLength={160}/></label>
  <label>Contanos el problema<textarea name="description" required maxLength={4000}/></label>
  <label>¿Dónde ocurrió?<input name="location" required maxLength={200}/></label>
  <label>Tipo de problema<select name="category" required><option>Agua</option><option>Electricidad</option><option>Accesos</option><option>Limpieza</option><option>Otro</option></select></label>
  <label>Prioridad<select name="priority"><option value="NORMAL">Normal</option><option value="HIGH">Urgente</option><option value="LOW">Baja</option></select></label>
  <p>Después de registrar la incidencia podés adjuntar una foto privada.</p>
  <button className="primary" disabled={pending}>{pending?"Registrando…":"Registrar incidencia"}</button>
  {state.error&&<p role="alert">{state.error}</p>}
 </form>;
}
