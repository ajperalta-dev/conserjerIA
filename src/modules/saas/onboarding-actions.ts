"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
import type { ActionResult } from "@/modules/properties/actions";
import { onboardingSteps } from "./plans";

const stepSchema = z.coerce.number().int().min(1).max(onboardingSteps.length);

export async function saveOnboardingProgress(_: ActionResult, form: FormData): Promise<ActionResult> {
  const scope = await requireScope();
  if (scope.role !== "ADMIN") return { error: "Solo administración puede guardar el progreso." };
  const db = await serverClient();
  try {
    const current = stepSchema.parse(form.get("current_step"));
    const skip = form.get("skip_step");
    const { data: existing, error: readError } = await db
      .from("organization_onboarding")
      .select("skipped_steps")
      .eq("organization_id", scope.organization_id)
      .maybeSingle();
    if (readError) throw readError;
    const skipped = new Set((existing?.skipped_steps ?? []).filter((n) => n >= 1 && n <= onboardingSteps.length));
    if (skip !== null) {
      const skippedStep = stepSchema.parse(skip);
      skipped.add(skippedStep);
    }
    const { error } = await db.from("organization_onboarding").upsert(
      {
        organization_id: scope.organization_id,
        current_step: Math.min(current + 1, onboardingSteps.length),
        skipped_steps: [...skipped].sort((a, b) => a - b),
        updated_by: scope.userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "organization_id" },
    );
    if (error) throw error;
    revalidatePath("/dashboard/onboarding");
    return { message: skip === null ? "Progreso guardado." : "Paso omitido por ahora; podés retomarlo después." };
  } catch {
    return { error: "No se pudo guardar el progreso. Revisá tu sesión e intentá de nuevo." };
  }
}

export async function resumeOnboarding(_: ActionResult, form: FormData): Promise<ActionResult> {
  const scope = await requireScope();
  if (scope.role !== "ADMIN") return { error: "Solo administración puede cambiar el paso actual." };
  const db = await serverClient();
  try {
    const step = stepSchema.parse(form.get("current_step"));
    const { error } = await db.from("organization_onboarding").upsert(
      { organization_id: scope.organization_id, current_step: step, updated_by: scope.userId, updated_at: new Date().toISOString() },
      { onConflict: "organization_id" },
    );
    if (error) throw error;
    revalidatePath("/dashboard/onboarding");
    return { message: "Paso guardado para continuar más tarde." };
  } catch {
    return { error: "No se pudo reanudar el asistente." };
  }
}
