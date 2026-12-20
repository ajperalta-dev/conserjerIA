import "@/modules/book/book.css";
import "@/modules/properties/properties.css";
import { Shell } from "@/components/shell";
import { verifiedSubject } from "@/integrations/supabase/session";
import { redirect } from "next/navigation";
import { requireScope } from "@/modules/identity/context";
import { allowedPlanFeatures } from "@/modules/saas/access";
export const dynamic = "force-dynamic";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await verifiedSubject())) redirect("/acceso");
  const scope = await requireScope();
  const features = await allowedPlanFeatures(scope.consortium_id);
  return (
    <Shell base="/dashboard" consortiumName={scope.consortiumName} features={features} role={scope.role}>
      {children}
    </Shell>
  );
}
