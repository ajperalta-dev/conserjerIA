import { CommunityView } from "@/modules/community/views";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ ruta?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [p, filters] = await Promise.all([params, searchParams]);
  return <CommunityView route={p.ruta ?? []} filters={filters} />;
}

export const metadata = { title: "Comunidad · ConserjerIA" };
