"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, LoaderCircle } from "lucide-react";
import { authenticate } from "@/app/acceso/actions";
type Mode = "password" | "signup" | "recovery" | "resend";
const copy = {
  resend: { title: "Confirmá tu email", description: "Solicitá un nuevo correo para activar tu cuenta.", submit: "Reenviar confirmación" },
  password: { title: "Bienvenido de nuevo", description: "Ingresá con tu email y contraseña.", submit: "Iniciar sesión" },
  signup: { title: "Creá tu cuenta", description: "Tu primer paso para una administración más simple.", submit: "Crear cuenta" },
  recovery: { title: "Recuperá tu acceso", description: "Te enviaremos un enlace para elegir una nueva contraseña.", submit: "Enviar enlace de recuperación" },
};
function AccessFields({ mode }: { mode: Mode }) {
  const [message, action, pending] = useActionState(authenticate, "");
  const [visible, setVisible] = useState(false);
  return <form action={action} className="access-form" aria-busy={pending}>
    <input type="hidden" name="mode" value={mode} />
    <label htmlFor="access-email">Email</label>
    <input id="access-email" name="email" type="email" autoComplete="email" placeholder="vos@ejemplo.com" required maxLength={254} />
    {(mode === "password" || mode === "signup") && <>
      <label htmlFor="access-password">Contraseña</label>
      <div className="access-password"><input id="access-password" name="password" type={visible ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={mode === "signup" ? 12 : 1} maxLength={128} aria-describedby={mode === "signup" ? "password-hint" : undefined} /><button type="button" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
    </>}
    {mode === "signup" && <><p id="password-hint" className="access-hint">Usá entre 12 y 128 caracteres.</p><label htmlFor="access-confirm">Confirmar contraseña</label><input id="access-confirm" name="password_confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /><p className="access-hint">Después confirmá tu email. El acceso a un consorcio se habilita mediante invitación.</p></>}
    {message && <p className="access-message" role="status" aria-live="polite">{message}</p>}
    <button className="access-submit" disabled={pending}>{pending ? <><LoaderCircle size={18} className="access-spinner" /> Procesando…</> : <>{copy[mode].submit}<ArrowRight size={18} /></>}</button>
  </form>;
}
export function AuthForm() {
  const [mode, setMode] = useState<Mode>("password");
  return <>
    <h1>{copy[mode].title}</h1><p className="access-description">{copy[mode].description}</p>
    {(mode === "password" || mode === "signup") && <div className="access-tabs" aria-label="Opciones de acceso"><button type="button" aria-pressed={mode === "password"} onClick={() => setMode("password")}>Iniciar sesión</button><button type="button" aria-pressed={mode === "signup"} onClick={() => setMode("signup")}>Crear cuenta</button></div>}
    <AccessFields key={mode} mode={mode} />
    <button className="access-text-button" type="button" onClick={() => setMode(mode === "recovery" || mode === "resend" ? "password" : "recovery")}>{mode === "recovery" || mode === "resend" ? "Volver a iniciar sesión" : "¿Olvidaste tu contraseña?"}</button>
    {mode !== "resend" && <button className="access-text-button" type="button" onClick={() => setMode("resend")}>Reenviar confirmación de email</button>}
    <div className="access-demo"><span>¿Querés conocer la plataforma?</span><Link href="/vista-previa">Explorar demo <ArrowRight size={16} /></Link></div>
  </>;
}
