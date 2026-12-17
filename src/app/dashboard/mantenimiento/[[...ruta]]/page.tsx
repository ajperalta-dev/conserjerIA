import { OperationsView } from "@/modules/operations/views";
import { requirePlanFeature } from "@/modules/saas/access";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ ruta?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requirePlanFeature("maintenance.manage");
  const [p, filters] = await Promise.all([params, searchParams]);
  return <OperationsView route={p.ruta ?? []} filters={filters} />;
}

export const metadata = { title: "Mantenimiento · ConserjerIA" };
