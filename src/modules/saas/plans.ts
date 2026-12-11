export const planFeatures = {
  STARTER: [
    "consortium.manage",
    "units.manage",
    "residents.manage",
    "expenses.manage",
    "documents.manage",
    "collections.basic",
  ],
  PROFESSIONAL: [
    "consortium.manage",
    "units.manage",
    "residents.manage",
    "expenses.manage",
    "documents.manage",
    "collections.basic",
    "collections.recurring",
    "automation.manage",
    "accounting.manage",
    "reconciliation.manage",
    "suppliers.manage",
    "maintenance.manage",
    "reports.advanced",
  ],
  ENTERPRISE: [
    "consortium.manage",
    "units.manage",
    "residents.manage",
    "expenses.manage",
    "documents.manage",
    "collections.basic",
    "collections.recurring",
    "automation.manage",
    "accounting.manage",
    "reconciliation.manage",
    "suppliers.manage",
    "maintenance.manage",
    "reports.advanced",
    "roles.custom",
    "integrations.api",
    "ai.manage",
    "branding.custom",
    "audit.advanced",
    "settings.enterprise",
  ],
} as const;

export type PlanId = keyof typeof planFeatures;
export type PlanFeature = (typeof planFeatures)[PlanId][number];

export const plans: ReadonlyArray<{
  id: PlanId;
  title: string;
  summary: string;
  pricing: "CONSORTIUM" | "UNIT" | "SUBSCRIPTION";
  maxConsortiums: number | null;
}> = [
  {
    id: "STARTER",
    title: "Starter",
    summary: "Un consorcio, unidades, residentes, expensas, documentos y cobranzas básicas.",
    pricing: "CONSORTIUM",
    maxConsortiums: 1,
  },
  {
    id: "PROFESSIONAL",
    title: "Professional",
    summary: "Administración multi-consorcio, contabilidad, proveedores, automatizaciones y reportes.",
    pricing: "CONSORTIUM",
    maxConsortiums: null,
  },
  {
    id: "ENTERPRISE",
    title: "Enterprise",
    summary: "Roles personalizados, API, IA, marca y auditoría empresarial.",
    pricing: "SUBSCRIPTION",
    maxConsortiums: null,
  },
];

export function hasPlanFeature(plan: string, feature: string): boolean {
  return Object.hasOwn(planFeatures, plan) &&
    (planFeatures as Record<string, readonly string[]>)[plan].includes(feature);
}

export function canAddConsortium(plan: string, current: number): boolean {
  const definition = plans.find((item) => item.id === plan);
  return definition !== undefined &&
    (definition.maxConsortiums === null || current < definition.maxConsortiums);
}

export const onboardingSteps = [
  { key: "organization", title: "Organización", href: "/dashboard/configuracion" },
  { key: "consortium", title: "Consorcio", href: "/dashboard/propiedades" },
  { key: "buildings", title: "Edificios", href: "/dashboard/propiedades" },
  { key: "units", title: "Unidades", href: "/dashboard/propiedades/unidades" },
  { key: "coefficients", title: "Coeficientes", href: "/dashboard/propiedades/unidades" },
  { key: "residents", title: "Residentes", href: "/dashboard/propiedades/residentes" },
  { key: "documents", title: "Documentación", href: "/dashboard/libro" },
  { key: "budget", title: "Presupuesto", href: "/dashboard/expensas" },
  { key: "collections", title: "Cobranzas", href: "/dashboard/cobranzas" },
  { key: "suppliers", title: "Proveedores", href: "/dashboard/servicios-y-pagos" },
  { key: "automations", title: "Automatizaciones", href: "/dashboard/configuracion/automatizaciones" },
  { key: "invitations", title: "Invitaciones", href: "/dashboard/propiedades/residentes" },
] as const;

export function firstIncompleteStep(done: readonly boolean[], skipped: readonly number[]) {
  const index = done.findIndex((value, i) => !value && !skipped.includes(i + 1));
  return index < 0 ? done.length + 1 : index + 1;
}
