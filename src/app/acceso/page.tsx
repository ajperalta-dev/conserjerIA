import Image from "next/image";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { AuthForm } from "@/components/auth-form";
import { serverClient } from "@/integrations/supabase/server";
import { profilesForRoles } from "@/modules/identity/portal-profile";
import "./access.css";
export default async function Access({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const client = await serverClient();
  const { data: { user } } = await client.auth.getUser();
  let profiles: ReturnType<typeof profilesForRoles> = [];
  let membershipState: "ready" | "empty" | "error" = "empty";
  if (user) {
    const { data, error } = await client
      .from("consortium_members")
      .select("role")
      .eq("user_id", user.id);
    if (error) membershipState = "error";
    else {
      profiles = profilesForRoles((data ?? []).map(({ role }) => role));
      if (!profiles.includes("ADMIN")) {
        const { data: organizationAdmins, error: organizationError } = await client
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", user.id)
          .eq("role", "ADMIN");
        if (organizationError) membershipState = "error";
        else if (organizationAdmins?.length) profiles = ["ADMIN", ...profiles];
        else {
          const { data: platformAdmin, error: platformError } = await client.rpc("is_platform_admin");
          if (platformError) membershipState = "error";
          else if (platformAdmin) profiles = ["ADMIN", ...profiles];
        }
      }
      if (membershipState !== "error") membershipState = profiles.length ? "ready" : "empty";
    }
  }
  return <main className="access-shell">
    <aside className="access-brand-panel"><Brand /><div className="access-pitch"><span className="access-kicker">ADMINISTRACIÓN INTELIGENTE</span><h2>Tu edificio.<br />Todo conectado.</h2><p>Un espacio para administrar, comunicar y cuidar lo que compartimos.</p><Image src="/brand/mendoza.svg" width={900} height={640} alt="" className="access-illustration" /></div><span className="access-location">Diseñado para consorcios en Argentina.</span></aside>
    <section className="access-content"><div className="access-box"><div className="access-mobile-brand"><Brand /></div>
      {params.error === "verificacion" && <p role="alert" className="access-message">El enlace venció o no pudo verificarse. Solicitá un nuevo correo desde recuperación de contraseña o reenviá la confirmación.</p>}
      {params.error === "perfil" && profiles.length > 0 && <p role="alert" className="access-message">Ese perfil no está asignado a tu cuenta. Elegí uno de los perfiles autorizados.</p>}
      {params.estado === "contrasena-actualizada" && <p role="status" className="access-message">Tu contraseña se actualizó. Elegí cómo ingresar.</p>}
      {params.estado === "registro-listo" && <p role="status" className="access-message">Tu cuenta está creada. Para acceder a un consorcio, necesitás una invitación o membresía.</p>}
      <AuthForm
        key={user?.id ?? "guest"} sessionEmail={user?.email ?? undefined}
        availableProfiles={profiles}
        membershipState={membershipState}
      />
      <nav className="access-legal" aria-label="Información legal"><Link href="/legal/privacidad">Privacidad</Link><span>·</span><Link href="/legal/terminos">Términos</Link><span>·</span><Link href="/">Volver al inicio</Link></nav>
    </div></section>
  </main>;
}
export const dynamic = "force-dynamic";

export const metadata = { title: "Ingresar · ConserjerIA" };
