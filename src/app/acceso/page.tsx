import Link from "next/link";
import { Brand } from "@/components/brand";
import { AuthForm } from "@/components/auth-form";
import { verifiedSubject } from "@/integrations/supabase/session";
import { redirect } from "next/navigation";
import "./access.css";
export default async function Access({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await verifiedSubject()) redirect("/entrar");
  const params = await searchParams;
  return <main className="access-shell">
    <aside className="access-brand-panel"><Brand /><div className="access-pitch"><span className="access-kicker">ADMINISTRACIÓN INTELIGENTE</span><h2>Tu edificio.<br />Todo conectado.</h2><p>Un espacio para administrar, comunicar y cuidar lo que compartimos.</p><div className="access-building" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div></div><span className="access-location">Diseñado para consorcios en Argentina.</span></aside>
    <section className="access-content"><div className="access-box"><div className="access-mobile-brand"><Brand /></div>
      {params.error === "verificacion" && <p role="alert" className="access-message">El enlace venció o no pudo verificarse. Solicitá un nuevo correo desde recuperación de contraseña o reenviá la confirmación.</p>}
      <AuthForm />
      <nav className="access-legal" aria-label="Información legal"><Link href="/legal/privacidad">Privacidad</Link><span>·</span><Link href="/legal/terminos">Términos</Link><span>·</span><Link href="/">Volver al inicio</Link></nav>
    </div></section>
  </main>;
}
export const dynamic = "force-dynamic";

export const metadata = { title: "Ingresar · ConserjerIA" };
