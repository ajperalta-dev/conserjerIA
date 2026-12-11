import { redirect } from "next/navigation";
import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
import type { PlanFeature } from "./plans";

const featureNames: readonly PlanFeature[] = [
  "collections.recurring", "accounting.manage", "suppliers.manage", "maintenance.manage", "automation.manage", "reports.advanced", "ai.manage",
];

export async function allowedPlanFeatures(consortiumId: string): Promise<PlanFeature[]> {
  const db = await serverClient();
  const checks = await Promise.all(featureNames.map((requested_feature) =>
    db.rpc("saas_can_use", { requested_consortium: consortiumId, requested_feature }),
  ));
  return featureNames.filter((_, index) => !checks[index].error && checks[index].data === true);
}

export async function assertPlanFeature(feature: PlanFeature, consortiumId?: string) {
  const scope = await requireScope();
  const db = await serverClient();
  const { data, error } = await db.rpc("saas_can_use", {
    requested_consortium: consortiumId ?? scope.consortium_id,
    requested_feature: feature,
  });
  if (error || !data)
    throw new Error("Esta función no está habilitada en la suscripción vigente.");
  return scope;
}

export async function requirePlanFeature(feature: PlanFeature) {
  const scope = await requireScope();
  const db = await serverClient();
  const { data, error } = await db.rpc("saas_can_use", {
    requested_consortium: scope.consortium_id,
    requested_feature: feature,
  });
  if (error || !data) redirect("/dashboard/suscripcion?feature=" + encodeURIComponent(feature));
  return scope;
}
