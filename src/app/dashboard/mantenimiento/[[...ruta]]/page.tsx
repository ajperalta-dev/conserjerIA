import { OperationsView } from "@/modules/operations/views";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ ruta?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [p, filters] = await Promise.all([params, searchParams]);
  return <OperationsView route={p.ruta ?? []} filters={filters} />;
}
