import { PayablesView } from "@/modules/payables/views";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ ruta?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [p, filters] = await Promise.all([params, searchParams]);
  return <PayablesView route={p.ruta ?? []} filters={filters} />;
}
