import Link from "next/link";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { OperationForm } from "@/modules/properties/forms";
import { subscriptionAction } from "@/modules/saas/subscription-actions";
import { plans } from "@/modules/saas/plans";

const ars = (value: number | null) => value === null
  ? "Precio pendiente de configuración"
  : new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(value / 100);

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ feature?: string }> }) {
  const scope = await requireScope();
  if (scope.role !== "ADMIN") return <p>La información de suscripción solo está disponible para administración.</p>;
  const db = await serverClient();
  const [subscription, catalog, events, invoices, consortiums] = await Promise.all([
    db.from("organization_subscriptions").select("*").eq("organization_id", scope.organization_id).maybeSingle(),
    db.from("saas_plans").select("id,display_name,description,pricing_mode,billing_interval,price_cents,currency,trial_days,limits").eq("active", true).order("id"),
    db.from("organization_billing_events").select("id,kind,from_plan,to_plan,amount_cents,currency,occurred_at").eq("organization_id", scope.organization_id).order("occurred_at", { ascending: false }).limit(50),
    db.from("saas_invoices").select("id,period_start,period_end,amount_cents,currency,status,issued_at,paid_at").eq("organization_id", scope.organization_id).order("created_at", { ascending: false }).limit(50),
    db.from("consortiums").select("id", { count: "exact", head: true }).eq("organization_id", scope.organization_id).is("archived_at", null),
  ]);
  if (subscription.error || catalog.error) return <p>No se pudo consultar la suscripción. Revisá la migración SaaS y el acceso de la organización.</p>;
  const current = subscription.data;
  const currentPlan = plans.find((plan) => plan.id === current?.plan);
  const currentCatalog = catalog.data?.find((plan) => plan.id === current?.plan);
  const price = current?.price_cents ?? currentCatalog?.price_cents ?? null;
  const { feature } = await searchParams;
  return <section className="property-section">
    <h1>Plan y suscripción</h1>
    <p>Los planes SaaS se facturan a la organización administradora y se mantienen separados de los fondos de cada consorcio. No se realizan cargos desde esta pantalla.</p>
    {!current ? <p>Suscripción sin configurar para esta organización. El acceso existente se conserva hasta que administración de plataforma defina el contrato.</p> : <>
      <article className="dashboard-kpi"><h2>{currentPlan?.title ?? current.plan}</h2><p>Estado: {current.status} · Precio: {ars(price)} · Modalidad: {current.pricing_mode}</p>
        {current.status === "TRIALING" && current.trial_ends_at && <p>Prueba gratuita hasta {new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "America/Argentina/Mendoza" }).format(new Date(current.trial_ends_at))}. No se cargó un medio de pago.</p>}
        {current.pending_plan && <p>Cambio solicitado a {current.pending_plan} el {current.pending_requested_at}; requiere confirmación para entrar en vigor.</p>}
        {current.cancel_at_period_end && <p>Cancelación solicitada para el fin del período vigente.</p>}
      </article>
      {feature && <p role="status">La función solicitada requiere revisar el plan y la vigencia de la suscripción.</p>}
      <h2>Planes disponibles</h2>
      <div className="grid3">{catalog.data?.map((item) => {
        const definition = plans.find((plan) => plan.id === item.id);
        const limits = typeof item.limits === "object" && item.limits !== null ? item.limits : {};
        const max = "max_consortiums" in limits ? limits.max_consortiums : null;
        return <article className="area" key={item.id}><h3>{definition?.title ?? item.display_name}</h3><p>{item.description}</p>
          <p>{ars(item.price_cents)} · {item.pricing_mode === "CONSORTIUM" ? "por consorcio" : item.pricing_mode === "UNIT" ? "por unidad" : "por suscripción"} · {item.billing_interval === "ANNUAL" ? "anual" : "mensual"}</p>
          <p>Límite: {max === 1 ? "1 consorcio" : "múltiples consorcios"}. Unidades/residentes sin tope comercial configurado.</p>
          {item.id !== current.plan && <OperationForm action={subscriptionAction} hidden={{ operation: "request_plan", plan: item.id }} submit="Solicitar cambio de plan" />}
        </article>;
      })}</div>
      <h2>Gestión</h2>
      <OperationForm action={subscriptionAction} hidden={{ operation: "cancel_at_period_end", cancel: String(!current.cancel_at_period_end) }} submit={current.cancel_at_period_end ? "Retirar solicitud de cancelación" : "Solicitar cancelación al cierre del período"} />
      {current.status === "TRIALING" && current.trial_ends_at && <p>Tras el vencimiento, las funciones del plan se suspenden hasta confirmar una suscripción. Los datos se conservan; no se borra información financiera.</p>}
    </>}
    <h2>Historial de facturación SaaS</h2>
    {!invoices.data?.length ? <p>No hay facturas de plataforma. La facturación SaaS y su proveedor de cobro aún no están configurados; no se generan facturas ni cargos ficticios.</p> : <ul>{invoices.data.map((invoice) => <li key={invoice.id}>{invoice.period_start}–{invoice.period_end} · {ars(invoice.amount_cents)} · {invoice.status}</li>)}</ul>}
    <h2>Solicitudes y actividad del plan</h2>
    {!events.data?.length ? <p>Sin eventos de facturación registrados.</p> : <ul>{events.data.map((event) => <li key={event.id}>{new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Mendoza" }).format(new Date(event.occurred_at))} · {event.kind}{event.from_plan && event.to_plan ? ` · ${event.from_plan} → ${event.to_plan}` : ""}{event.amount_cents !== null ? ` · ${ars(event.amount_cents)}` : ""}</li>)}</ul>}
    <p>Consorcios activos de la organización: {consortiums.count ?? "No disponible"}. Un downgrade a Starter solo se aplica luego de respetar el límite de un consorcio.</p>
    <p>Conexión de pagos SaaS y precios publicados: pendientes de definir y verificar. Mercado Pago de cobranzas de consorcios no se reutiliza para facturar la plataforma.</p>
    <Link href="/dashboard/configuracion">Volver a Configuración</Link>
  </section>;
}

export const metadata = { title: "Suscripción · ConserjerIA" };
