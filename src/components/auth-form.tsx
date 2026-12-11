"use client";
import { useActionState } from "react";
import { authenticate } from "@/app/acceso/actions";
export function AuthForm() {
  const [message, action, pending] = useActionState(authenticate, "");
  return (
    <form action={action} className="account-form">
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Contraseña
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={8}
        />
      </label>
      <label>
        <span>
          Repetir contraseña <span className="muted">(solo para crear cuenta)</span>
        </span>
        <input
          name="password_confirmation"
          type="password"
          autoComplete="new-password"
        />
      </label>
      <p className="muted">
        Para crear una cuenta, usá una contraseña de al menos 12 caracteres.
        Después confirmá tu email. Las cuentas nuevas no reciben acceso a un
        consorcio hasta aceptar una invitación.
      </p>
      <button
        className="primary"
        name="mode"
        value="password"
        disabled={pending}
      >
        Iniciar sesión
      </button>
      <button className="outline" name="mode" value="signup" disabled={pending}>
        Crear cuenta
      </button>
      <div className="auth-help">
        <strong>¿Qué es un magic link?</strong>
        <p>
          Es un enlace de un solo uso que llega por email e inicia tu sesión sin
          contraseña. En ConserjerIA es para cuentas existentes; para registrarte,
          usá “Crear cuenta”.
        </p>
      </div>
      <button className="outline" name="mode" value="magic" disabled={pending}>
        Enviarme un magic link
      </button>
      <button
        className="outline"
        name="mode"
        value="recovery"
        disabled={pending}
      >
        Recuperar contraseña
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
