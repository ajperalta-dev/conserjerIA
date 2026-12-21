"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, LoaderCircle, Building2, KeyRound, UserRound, UsersRound } from "lucide-react";
import {
  authenticate,
  continueWithProfile,
  signOutCurrent,
} from "@/app/acceso/actions";
import {
  portalProfileDescriptions,
  portalProfileLabels,
  portalProfiles,
  type PortalProfile,
} from "@/modules/identity/portal-profile";

type Mode = "password" | "signup" | "recovery" | "resend";
type MembershipState = "ready" | "empty" | "error";
const copy = {
  resend: { title: "Confirmá tu email", description: "Solicitá un nuevo correo para activar tu cuenta.", submit: "Reenviar confirmación" },
  password: { title: "Iniciar sesión", description: "Elegí tu perfil e ingresá con tu email y contraseña.", submit: "Ingresar" },
  signup: { title: "Creá tu cuenta", description: "Registrate con tu email. El acceso a un consorcio se habilita por invitación.", submit: "Crear cuenta" },
  recovery: { title: "Recuperá tu acceso", description: "Te enviaremos un enlace para elegir una nueva contraseña.", submit: "Enviar enlace de recuperación" },
};

const profileIcons = {
  ADMIN: Building2,
  OWNER: UserRound,
  TENANT: KeyRound,
  COLLABORATOR: UsersRound,
};

function AccessFields({ mode, profile }: { mode: Mode; profile: PortalProfile | null }) {
  const [message, action, pending] = useActionState(authenticate, "");
  const [visible, setVisible] = useState(false);
  return <form action={action} className="access-form" aria-busy={pending}>
    <input type="hidden" name="mode" value={mode} />
    {mode === "password" && <input type="hidden" name="portal_profile" value={profile ?? ""} />}
    <label htmlFor="access-email">Email</label>
    <input id="access-email" name="email" type="email" autoComplete="email" placeholder="vos@ejemplo.com" required maxLength={254} />
    {(mode === "password" || mode === "signup") && <>
      <label htmlFor="access-password">Contraseña</label>
      <div className="access-password"><input id="access-password" name="password" type={visible ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={mode === "signup" ? 12 : 1} maxLength={128} aria-describedby={mode === "signup" ? "password-hint" : undefined} /><button type="button" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
    </>}
    {mode === "signup" && <><p id="password-hint" className="access-hint">Usá entre 12 y 128 caracteres.</p><label htmlFor="access-confirm">Confirmar contraseña</label><input id="access-confirm" name="password_confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /><p className="access-hint">Crear una cuenta no asigna permisos ni reemplaza una invitación.</p></>}
    {message && <p className="access-message" role="status" aria-live="polite">{message}</p>}
    <button className="access-submit" disabled={pending || (mode === "password" && !profile)}>{pending ? <><LoaderCircle size={18} className="access-spinner" /> Procesando…</> : <>{copy[mode].submit}<ArrowRight size={18} /></>}</button>
  </form>;
}

function ProfileChoices({
  profiles,
  selected,
  onSelect,
}: {
  profiles: readonly PortalProfile[];
  selected?: PortalProfile | null;
  onSelect?: (profile: PortalProfile) => void;
}) {
  return <div className="access-profiles" role={onSelect ? "group" : undefined} aria-label={onSelect ? "Elegí tu perfil" : undefined}>
    {profiles.map((profile) => {
      const Icon = profileIcons[profile];
      const content = <><Icon size={20} aria-hidden="true" /><span><strong>{portalProfileLabels[profile]}</strong><small>{portalProfileDescriptions[profile]}</small></span>{onSelect && <span className="access-choice-mark" aria-hidden="true" />}</>;
      return onSelect ? <button key={profile} className="access-profile" type="button" aria-label={`Elegir perfil ${portalProfileLabels[profile]}`} aria-pressed={selected === profile} onClick={() => onSelect(profile)}>{content}</button> : <form key={profile} action={continueWithProfile}>
        <input type="hidden" name="portal_profile" value={profile} />
        <button className="access-profile access-profile-continue" type="submit" aria-label={`Continuar como ${portalProfileLabels[profile]}`}>{content}</button>
      </form>;
    })}
  </div>;
}

export function AuthForm({
  sessionEmail,
  availableProfiles,
  membershipState = "empty",
}: {
  sessionEmail?: string;
  availableProfiles?: readonly PortalProfile[];
  membershipState?: MembershipState;
}) {
  const [mode, setMode] = useState<Mode>("password");
  const [selectedProfile, setSelectedProfile] = useState<PortalProfile | null>(null);
  const sessionProfiles = availableProfiles ?? [];

  if (sessionEmail) return <>
    <h1>Elegí cómo ingresar</h1>
    <p className="access-description">Sesión iniciada como <strong>{sessionEmail}</strong>. Seleccioná un perfil para continuar.</p>
    {membershipState === "error" ? <p className="access-message" role="alert">No pudimos verificar tus accesos. Volvé a intentarlo más tarde.</p> : sessionProfiles.length ? <>
      <ProfileChoices profiles={sessionProfiles} />
      <p className="access-hint access-security-note">Tus permisos dependen del rol asignado en cada consorcio.</p>
    </> : <>
      <p className="access-message" role="status">Tu cuenta todavía no tiene un consorcio asignado. La administración debe habilitar tu acceso.</p>
      <p className="access-hint"><Link href="/cuenta">Ver el estado de mi cuenta</Link></p>
    </>}
    <form className="access-switch-account" action={signOutCurrent}><button className="access-text-button" type="submit">Usar otra cuenta</button></form>
    <div className="access-demo"><span>¿Querés conocer la plataforma?</span><Link href="/vista-previa">Explorar demo <ArrowRight size={16} /></Link></div>
  </>;

  return <>
    <h1>{copy[mode].title}</h1><p className="access-description">{copy[mode].description}</p>
    {(mode === "password" || mode === "signup") && <div className="access-tabs" aria-label="Opciones de acceso"><button type="button" aria-pressed={mode === "password"} onClick={() => setMode("password")}>Iniciar sesión</button><button type="button" aria-pressed={mode === "signup"} onClick={() => setMode("signup")}>Crear cuenta</button></div>}
    {mode === "password" && <>
      <p className="access-choice-label">Ingresar como</p>
      <ProfileChoices profiles={portalProfiles.slice(0,3)} selected={selectedProfile} onSelect={setSelectedProfile} />
      <button type="button" className="other-profile" aria-pressed={selectedProfile==="COLLABORATOR"} onClick={()=>setSelectedProfile("COLLABORATOR")}>{selectedProfile==="COLLABORATOR" ? "✓ Colaborador seleccionado" : "Acceso para contadores, consejo y mantenimiento"}</button>
    </>}
    <AccessFields key={mode} mode={mode} profile={selectedProfile} />
    {mode !== "signup" && <button className="access-text-button" type="button" onClick={() => setMode(mode === "recovery" || mode === "resend" ? "password" : "recovery")}>{mode === "recovery" || mode === "resend" ? "Volver a iniciar sesión" : "¿Olvidaste tu contraseña?"}</button>}
    {mode === "password" && <button className="access-text-button" type="button" onClick={() => setMode("resend")}>Reenviar confirmación de email</button>}
    <div className="access-demo"><span>¿Querés conocer la plataforma?</span><Link href="/vista-previa">Explorar demo <ArrowRight size={16} /></Link></div>
  </>;
}
