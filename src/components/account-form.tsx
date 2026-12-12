"use client";
import { useActionState } from "react";
import { saveAccount, acceptInvitation } from "@/app/cuenta/actions";
export function AccountForm({ name, passwordOnly = false }: { name: string; passwordOnly?: boolean }) {
  const [message, action, pending] = useActionState(saveAccount, "");
  return <form action={action} className="account-form">
    {passwordOnly ? <label>Nueva contraseña<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /><span className="muted">Usá entre 12 y 128 caracteres.</span></label> : <label>Nombre y apellido<input name="name" defaultValue={name} required maxLength={120} autoComplete="name" /></label>}
    <button disabled={pending} className="primary">{pending ? "Guardando…" : passwordOnly ? "Actualizar contraseña" : "Guardar perfil"}</button>
    {message && <p role="status">{message}</p>}
  </form>;
}
export function AcceptInvitation({ id }: { id: string }) {
  const [message, action, pending] = useActionState(acceptInvitation, "");
  return <form action={action}><input type="hidden" name="invitation" value={id} /><button className="primary" disabled={pending}>{pending ? "Aceptando…" : "Aceptar invitación"}</button>{message && <p role="status">{message}</p>}</form>;
}
