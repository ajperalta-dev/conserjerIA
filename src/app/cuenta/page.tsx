import { verifiedSubject } from "@/integrations/supabase/session";
import { serverClient } from "@/integrations/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AccountForm, AcceptInvitation } from "@/components/account-form";
import { Brand } from "@/components/brand";
import "./account.css";
import { MfaForm } from "@/components/mfa-form";
import { signOut } from "./actions";
export default async function Account() {
  if (!(await verifiedSubject())) redirect("/acceso");
  const client = await serverClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/acceso");
  const { data } = await client
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  const { data: invitations } = await client.from("invitations")
    .select("id,consortium_id").eq("email", user.email?.toLowerCase() ?? "")
    .is("accepted_at", null).gt("expires_at", new Date().toISOString());
  const { data: memberships, error: membershipError } = await client.from("consortium_members")
    .select("consortium_id").eq("user_id", user.id);
  return <main className="profile-page">
    <header className="profile-header"><Brand /><Link href="/entrar">Ir a mi espacio de trabajo →</Link></header>
    <div className="profile-body"><h1>Mi cuenta</h1><p className="muted">Tu perfil, tu acceso y la seguridad de tu cuenta.</p>
      <section className="profile-panel"><h2>Perfil personal</h2><p className="profile-email">{user.email}</p><AccountForm name={data?.display_name ?? ""} /></section>
      <section className="profile-panel"><h2>Mi espacio de trabajo</h2>
        {membershipError ? <p>No pudimos consultar tus consorcios. Intentá nuevamente más tarde.</p> : memberships?.length ? <><p>Ya tenés acceso a un consorcio. Elegí tu espacio para comenzar.</p><Link className="primary" href="/entrar">Ingresar a mis consorcios</Link></> : <><p>Tu cuenta está creada. Todavía no tenés un consorcio asignado.</p><p className="muted">Si sos residente, pedile a tu administración que te invite con este email. Si administrás un edificio, la organización necesita habilitar tu acceso.</p><Link href="/vista-previa">Mientras tanto, explorar la demo →</Link></>}
        {!!invitations?.length && <div className="profile-invitations"><h3>Invitaciones pendientes</h3><p>Te invitaron a participar en un consorcio. Aceptá para habilitar tu acceso.</p>{invitations.map(invitation => <AcceptInvitation key={invitation.id} id={invitation.id} />)}</div>}
      </section>
      <section className="profile-panel"><h2>Seguridad</h2><details><summary>Cambiar contraseña</summary><AccountForm name="" passwordOnly /></details><details><summary>Verificación en dos pasos</summary><p className="muted">Protegé tu cuenta con una aplicación autenticadora. Puede ser obligatoria para operaciones administrativas sensibles.</p><MfaForm /></details></section>
      <form className="profile-signout" action={signOut}><button className="outline">Cerrar sesión en todos los dispositivos</button></form>
    </div>
  </main>;
}
export const dynamic = "force-dynamic";

export const metadata = { title: "Mi cuenta · ConserjerIA" };
