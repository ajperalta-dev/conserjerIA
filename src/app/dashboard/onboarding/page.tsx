import Link from "next/link";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { OperationForm } from "@/modules/properties/forms";
import { saveOnboardingProgress, resumeOnboarding } from "@/modules/saas/onboarding-actions";
import { firstIncompleteStep, onboardingSteps } from "@/modules/saas/plans";

type CountTable = "buildings" | "units" | "unit_coefficients" | "residents" | "book_documents" | "budgets" | "settlements" | "suppliers" | "automation_rules" | "invitations";

export default async function OnboardingPage() {
  const scope = await requireScope();
  if (scope.role !== "ADMIN") return <p>El asistente de configuración está disponible para administración.</p>;
  const db = await serverClient();
  const [{ data: organization }, { data: properties }, { data: saved }] = await Promise.all([
    db.from("organizations").select("id,name").eq("id", scope.organization_id).maybeSingle(),
    db.from("consortiums").select("id").eq("organization_id", scope.organization_id).is("archived_at", null),
    db.from("organization_onboarding").select("current_step,skipped_steps").eq("organization_id", scope.organization_id).maybeSingle(),
  ]);
  const ids = (properties ?? []).map((property) => property.id);
  async function count(table: CountTable) {
    if (!ids.length) return 0;
    const options = { count: "exact" as const, head: true as const };
    if (table === "settlements") {
      const result = await db.from("settlements").select("id", options).in("consortium_id", ids).eq("state", "PUBLISHED");
      return result.error ? 0 : result.count ?? 0;
    }
    if (table === "automation_rules") {
      const result = await db.from("automation_rules").select("id", options).in("consortium_id", ids).eq("enabled", true);
      return result.error ? 0 : result.count ?? 0;
    }
    if (table === "invitations") {
      const result = await db.from("invitations").select("id", options).in("consortium_id", ids).not("accepted_at", "is", null);
      return result.error ? 0 : result.count ?? 0;
    }
    const result = await db.from(table).select("id", options).in("consortium_id", ids);
    return result.error ? 0 : result.count ?? 0;
  }
  const [buildings, units, coefficients, residents, documents, budgets, settlements, suppliers, automations, invitations] = await Promise.all([
    count("buildings"), count("units"), count("unit_coefficients"), count("residents"), count("book_documents"), count("budgets"), count("settlements"), count("suppliers"), count("automation_rules"), count("invitations"),
  ]);
  const counts = [organization ? 1 : 0, ids.length, buildings, units, coefficients, residents, documents, budgets, settlements, suppliers, automations, invitations];
  const complete = counts.map((amount) => amount > 0);
  const skipped = saved?.skipped_steps ?? [];
  const suggested = firstIncompleteStep(complete, skipped);
  const progress = complete.filter((done, index) => done || skipped.includes(index + 1)).length;
  const currentStep = suggested <= onboardingSteps.length
    ? saved?.current_step ?? suggested
    : undefined;
  const current = currentStep ? onboardingSteps[currentStep - 1] : undefined;
  return <section className="property-section">
    <h1>Configuración inicial</h1>
    <p>{organization?.name ?? "Organización"} · El progreso se guarda por organización para continuarlo más tarde. Los pasos se consideran completos al encontrar registros reales; omitirlos queda identificado como tal.</p>
    <div className="dashboard-kpi"><h2>{Math.min(progress, onboardingSteps.length)} de {onboardingSteps.length} pasos con datos u omitidos</h2><progress value={Math.min(progress, onboardingSteps.length)} max={onboardingSteps.length} aria-label="Progreso del onboarding" /></div>
    <ol className="onboarding-list">{onboardingSteps.map((step, index) => {
      const stepNo = index + 1;
      const isSkipped = skipped.includes(stepNo);
      return <li key={step.key} className="onboarding-item">
        <div><h2>{stepNo}. {step.title}</h2><p>{complete[index] ? `${counts[index]} registro(s) verificado(s)` : isSkipped ? "Omitido por administración" : "Pendiente de configurar"}</p></div>
        <div className="onboarding-actions"><Link href={step.href}>Abrir módulo</Link>
          {stepNo !== currentStep && <OperationForm action={resumeOnboarding} hidden={{ current_step: String(stepNo) }} submit="Continuar aquí" />}
        </div>
      </li>;
    })}</ol>
    {current && <article className="dashboard-kpi"><h2>Continuar: {current.title}</h2><p>El asistente te lleva al módulo existente; los datos se guardan en ese módulo y no se duplican en onboarding.</p>
      <div className="onboarding-actions"><Link className="primary" href={current.href}>Abrir paso</Link>
        <OperationForm action={saveOnboardingProgress} hidden={{ current_step: String(currentStep!) }} submit={currentStep === onboardingSteps.length ? "Guardar finalización" : "Guardar y seguir"} />
        {!complete[currentStep! - 1] && !skipped.includes(currentStep!) && <OperationForm action={saveOnboardingProgress} hidden={{ current_step: String(currentStep!), skip_step: String(currentStep!) }} submit="Omitir por ahora" />}
      </div>
    </article>}
    {!current && <p>La lista de configuración quedó completa según los datos actuales u omisiones registradas.</p>}
  </section>;
}

export const metadata = { title: "Primeros pasos · ConserjerIA" };
