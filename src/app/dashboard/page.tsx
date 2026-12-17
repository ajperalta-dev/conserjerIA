import { Dashboard } from "@/modules/book/dashboard";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <Dashboard filters={await searchParams} />;
}

export const metadata = { title: "Inicio · ConserjerIA" };
