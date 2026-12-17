import { serverClient } from "@/integrations/supabase/server";
import { OperationForm } from "@/modules/properties/forms";
import { platformPlanAction } from "@/modules/saas/platform-actions";

const ars = (cents: number | null) => cents === null ? "" : (cents / 100).toFixed(2);

export default async function PlanCatalogPage() {
  const db = await serverClient();
  const { data: admin, error: authError } = await db.rpc("is_platform_admin");
  if (authError || !admin) return <section><h1>Acceso restringido</h1><p>Solo una cuenta incluida en la tabla privada platform_admins puede modificar precios, funcionalidades o límites.</p></section>;
  const { data, error } = await db.from("saas_plans").select("id,display_name,description,pricing_mode,billing_interval,price_cents,trial_days,features,limits,active").order("id");
  if (error) return <p>Catálogo de planes no disponible; aplicar las migraciones SaaS.</p>;
  return <main className="landing" style={{ paddingBlock: 32 }}><h1>Catálogo SaaS</h1><p>Los cambios modifican los permisos para las nuevas solicitudes y quedan registrados con valor anterior/nuevo. El precio guardado no activa cobros ni actualiza contratos existentes.</p>
    {data.map((plan)=><article className="area" key={plan.id}><h2>{plan.display_name} · {plan.id}</h2><p>{plan.description}</p>
      <OperationForm action={platformPlanAction} hidden={{ plan: plan.id }} submit="Guardar configuración">
        <label>Modalidad de precio<select name="pricing_mode" defaultValue={plan.pricing_mode}><option value="SUBSCRIPTION">Por suscripción</option><option value="CONSORTIUM">Por consorcio</option><option value="UNIT">Por unidad</option></select></label>
        <label>Frecuencia de facturación<select name="billing_interval" defaultValue={plan.billing_interval}><option value="MONTHLY">Mensual</option><option value="ANNUAL">Anual</option></select></label>
        <label>Precio ARS<input name="price_ars" inputMode="decimal" defaultValue={ars(plan.price_cents)} placeholder="Vacío hasta definir el precio" /></label>
        <label>Días de prueba gratuita<input name="trial_days" type="number" min="0" max="90" defaultValue={plan.trial_days} required /></label>
        <label>Máximo de consorcios<input name="max_consortiums" type="number" min="1" max="100000" defaultValue={plan.limits && typeof plan.limits === "object" && !Array.isArray(plan.limits) && typeof plan.limits.max_consortiums === "number" ? plan.limits.max_consortiums : ""} placeholder="Sin límite configurado" /></label>
        <label>Permisos habilitados (uno por línea)<textarea name="features" rows={6} defaultValue={plan.features.join("\n")} required /></label>
        <label>Estado<select name="active" defaultValue={String(plan.active)}><option value="true">Activo</option><option value="false">Deshabilitado para nuevas asignaciones</option></select></label>
      </OperationForm>
    </article>)}
  </main>;
}

export const metadata = { title: "Planes de plataforma · ConserjerIA" };
