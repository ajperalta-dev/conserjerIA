import Link from "next/link";
import { verifiedSubject } from "@/integrations/supabase/session";
import { redirect } from "next/navigation";
import { PasswordResetForm } from "@/components/password-reset-form";
import { Brand } from "@/components/brand";
import "../access.css";
export default async function NewPassword() {
  if (!(await verifiedSubject())) redirect("/acceso?error=verificacion");
  return <main className="access-content" style={{ minHeight: "100svh" }}><section className="access-box"><Brand /><h1 style={{ marginTop: 32 }}>Elegí tu nueva contraseña</h1><p className="access-description">Usá una contraseña única de al menos 12 caracteres.</p><PasswordResetForm /><Link href="/acceso" className="access-text-button">← Volver al acceso</Link></section></main>;
}

export const metadata = { title: "Nueva contraseña · ConserjerIA" };
