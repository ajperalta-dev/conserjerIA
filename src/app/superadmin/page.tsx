import Link from "next/link";
import { serverClient } from "@/integrations/supabase/server";

type Metrics = Record<string, string | number | boolean | null>;
const labels: Record<string, string> = {
  organizations: "Organizaciones",
  consortiums: "Consorcios",
  units: "Unidades",
  users: "Cuentas de usuario",
  subscriptions_active: "Suscripciones activas",
  subscriptions_trialing: "Pruebas gratuitas vigentes",
  subscriptions_trial_expired: "Pruebas vencidas",
  subscriptions_past_due: "Suscripciones con deuda",
  subscription_plan_changes_pending: "Cambios de plan pendientes",
  subscriptions_canceled_30d: "Cancelaciones en 30 días",
  saas_invoices: "Facturas SaaS registradas",
  storage_objects: "Objetos almacenados",
  ai_operations_30d: "Operaciones de IA en 30 días",
  ai_failed_30d: "Operaciones de IA fallidas",
  community_delivery_failed: "Entregas comunitarias fallidas",
};
function display(key: string, value: unknown) {
  if (typeof value !== "number") return "Sin base configurada";
  if (["mrr_cents", "arr_cents"].includes(key)) return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(value / 100);
  if (key === "ai_capacity_reserved_micro_usd_30d") return `USD ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(value / 1_000_000)} reservados`;
  return new Intl.NumberFormat("es-AR").format(value);
}

export default async function PlatformOverview() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return <p>Iniciá sesión para continuar.</p>;
  const { data: admin, error: adminError } = await db.rpc("is_platform_admin");
  if (adminError || !admin) return <section><h1>Administración de plataforma</h1><p>Acceso restringido. Este panel no utiliza metadatos de perfil para autorizar.</p><Link href="/dashboard">Volver</Link></section>;
  const { data, error } = await db.rpc("platform_metrics");
  if (error || !data || typeof data !== "object" || Array.isArray(data)) return <section><h1>Administración de plataforma</h1><p>Métricas agregadas temporalmente no disponibles. El acceso quedó limitado a la verificación de identidad y no se consultaron datos de cliente.</p></section>;
  const metrics = data as Metrics;
  const integrations = [
    ["Supabase", Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)],
    ["Mercado Pago · cobranzas de consorcios", Boolean(process.env.MP_ACCOUNTS_JSON && process.env.PAYMENTS_LIVE_ENABLED === "true")],
    ["Resend", Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM)],
    ["WhatsApp Business", Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)],
    ["Web Push", Boolean(process.env.COMMUNITY_VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_COMMUNITY_VAPID_KEY)],
    ["OpenAI", Boolean(process.env.OPENAI_API_KEY && process.env.AI_GOVERNANCE_ENABLED === "true")],
  ] as const;
  return <main className="landing" style={{ paddingBlock: 32 }}>
    <header className="sitehead"><strong>ConserjerIA · Plataforma</strong><nav><Link href="/superadmin/planes">Configurar planes</Link><Link href="/dashboard">Panel de consorcio</Link></nav></header>
    <section className="areas"><small>SUPERADMIN</small><h1>Vista agregada de plataforma</h1><p>Solo indicadores agregados. No expone nombres, contactos, documentos, saldos ni movimientos de clientes. Cada consulta deja una marca de auditoría.</p>
      <h2>Organizaciones y suscripciones</h2><div className="grid3">{Object.entries(labels).map(([key,label])=><article className="metric" key={key}><h3>{label}</h3><p>{display(key,metrics[key])}</p></article>)}</div>
      <div className="grid3"><article className="metric"><h3>MRR SaaS</h3><p>{display("mrr_cents",metrics.mrr_cents)}</p><p>Calculado solo sobre planes activos con tarifas acordadas y registradas. El valor retenido no es ingreso.</p></article><article className="metric"><h3>ARR SaaS</h3><p>{display("arr_cents",metrics.arr_cents)}</p><p>Estimación mensual normalizada × 12; pendiente mientras falte una tarifa validada.</p></article><article className="metric"><h3>Churn</h3><p>{display("subscriptions_canceled_30d",metrics.subscriptions_canceled_30d)} cancelaciones recientes</p><p>La tasa porcentual no se calcula hasta disponer de snapshots de suscripciones y denominador histórico.</p></article></div>
      <h2>IA, almacenamiento y errores</h2><div className="grid3"><article className="metric"><h3>Capacidad de IA reservada</h3><p>{display("ai_capacity_reserved_micro_usd_30d",metrics.ai_capacity_reserved_micro_usd_30d)}</p><p>Reserva de capacidad; no equivale al costo final facturado por el proveedor.</p></article></div>
      <h2>Credenciales detectadas en producción</h2><p>La presencia de configuración no comprueba que la integración responda ni que esté autorizada para ejecutar operaciones reales.</p><ul>{integrations.map(([name,ready])=><li key={name}>{name}: {ready ? "variables detectadas; verificación de entrega pendiente" : "no configurado o deshabilitado"}</li>)}</ul>
      <p>Uso de almacenamiento: el panel cuenta objetos, pero el tamaño/retención y las métricas de errores HTTP deben verificarse en Supabase/Vercel. No se declaran costos de IA ni churn porcentual sin fuente medible.</p>
    </section>
  </main>;
}

export const metadata = { title: "Administración de plataforma · ConserjerIA" };
