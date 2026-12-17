import Link from "next/link";
import { serverClient } from "@/integrations/supabase/server";

export default async function Configuration() {
  const db = await serverClient();
  const { data: platformAdmin } = await db.rpc("is_platform_admin");
  return <section className="property-section">
    <h1>Configuración</h1>
    <nav aria-label="Configuración de cuenta" className="onboarding-actions">
      <Link href="/dashboard/suscripcion">Plan y facturación</Link>
      <Link href="/dashboard/onboarding">Continuar configuración inicial</Link>
      <Link href="/dashboard/configuracion/automatizaciones">Automatizaciones</Link>
      {platformAdmin && <Link href="/superadmin">Administración de plataforma</Link>}
    </nav>
  </section>;
}

export const metadata = { title: "Configuración · ConserjerIA" };
