import { PayablesView } from "@/modules/payables/views";
import { requirePlanFeature } from "@/modules/saas/access";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ ruta?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requirePlanFeature("suppliers.manage");
  const [p, filters] = await Promise.all([params, searchParams]);
  return <PayablesView route={p.ruta ?? []} filters={filters} />;
}

export const metadata = { title: "Servicios y pagos · ConserjerIA" };
