"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
import type { ActionResult } from "@/modules/properties/actions";
import type { Database } from "@/types/database";

export async function subscriptionAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  const scope = await requireScope();
  if (scope.role !== "ADMIN") return { error: "Solo administración puede gestionar el plan." };
  const db = await serverClient();
  try {
    const operation = z.enum(["request_plan", "cancel_at_period_end"]).parse(form.get("operation"));
    let update: Database["public"]["Tables"]["organization_subscriptions"]["Update"];
    if (operation === "request_plan") {
      const target = z.enum(["STARTER", "PROFESSIONAL", "ENTERPRISE"]).parse(form.get("plan"));
      const { data: current, error: currentError } = await db
        .from("organization_subscriptions")
        .select("plan")
        .eq("organization_id", scope.organization_id)
        .single();
      if (currentError) throw Error("No hay una suscripción configurada para esta organización.");
      if (current.plan === target) throw Error("La organización ya tiene ese plan.");
      const { data: active, error: activeError } = await db.from("saas_plans").select("id").eq("id", target).eq("active", true).single();
      if (activeError || !active) throw Error("El plan seleccionado no está disponible.");
      update = { pending_plan: target, pending_requested_at: new Date().toISOString() };
    } else {
      update = { cancel_at_period_end: form.get("cancel") === "true" };
    }
    const { error } = await db
      .from("organization_subscriptions")
      .update(update)
      .eq("organization_id", scope.organization_id)
      .select("id")
      .single();
    if (error) throw Error("La solicitud no pudo guardarse. Revisá que tu organización tenga una suscripción activa.");
    revalidatePath("/dashboard/suscripcion");
    return { message: operation === "request_plan" ? "Solicitud registrada; el cambio no se activa hasta su confirmación." : "Preferencia de cancelación actualizada; no se ejecutó ningún cobro ni cancelación automática." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo actualizar la suscripción." };
  }
}
