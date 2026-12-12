"use client";
import { useActionState } from "react";
import { resetPassword } from "@/app/acceso/actions";
export function PasswordResetForm() {
  const [message, action, pending] = useActionState(resetPassword, "");
  return <form action={action} className="access-form"><label htmlFor="new-password">Nueva contraseña</label><input id="new-password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /><label htmlFor="confirm-password">Confirmar contraseña</label><input id="confirm-password" name="password_confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />{message && <p role="status" className="access-message">{message}</p>}<button className="access-submit" disabled={pending}>{pending ? "Guardando…" : "Guardar contraseña e ingresar"}</button></form>;
}
