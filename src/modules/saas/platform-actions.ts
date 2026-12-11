"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverClient } from "@/integrations/supabase/server";
import { cents } from "@/modules/finance/engine";
import type { ActionResult } from "@/modules/properties/actions";
import type { Json } from "@/types/database";

const planId = z.enum(["STARTER", "PROFESSIONAL", "ENTERPRISE"]);
const feature = z.string().regex(/^[a-z][a-z0-9.]{1,79}$/);

export async function platformPlanAction(_: ActionResult, form: FormData): Promise<ActionResult> {
  const db = await serverClient();
  const { data: authorized, error: authorizationError } = await db.rpc("is_platform_admin");
  if (authorizationError || !authorized) return { error: "Operación reservada a administración de plataforma." };
  try {
    const id = planId.parse(form.get("plan"));
    const pricingMode = z.enum(["SUBSCRIPTION", "CONSORTIUM", "UNIT"]).parse(form.get("pricing_mode"));
    const billingInterval = z.enum(["MONTHLY", "ANNUAL"]).parse(form.get("billing_interval"));
    const trialDays = z.coerce.number().int().min(0).max(90).parse(form.get("trial_days"));
    const active = z.enum(["true", "false"]).parse(form.get("active")) === "true";
    const priceInput = String(form.get("price_ars") ?? "").trim();
    const priceCents = priceInput ? cents(priceInput) : null;
    if (priceCents !== null && (priceCents < 0n || priceCents > BigInt(Number.MAX_SAFE_INTEGER))) throw Error("Precio fuera de rango.");
    const maxInput = String(form.get("max_consortiums") ?? "").trim();
    const maxConsortiums = maxInput ? z.coerce.number().int().min(1).max(100000).parse(maxInput) : null;
    const features = [...new Set(String(form.get("features") ?? "").split(/[\s,;]+/).filter(Boolean).map((value) => feature.parse(value)))];
    if (!features.length || features.length > 40) throw Error("Ingresá entre 1 y 40 permisos explícitos.");
    const limits = { max_consortiums: maxConsortiums } as Exclude<Json, null>;
    const { error } = await db.from("saas_plans").update({
      pricing_mode: pricingMode,
      billing_interval: billingInterval,
      price_cents: priceCents === null ? null : Number(priceCents),
      trial_days: trialDays,
      features,
      limits,
      active,
      updated_at: new Date().toISOString(),
    }).eq("id", id).select("id").single();
    if (error) throw Error("No se pudo actualizar el catálogo; verificá el rol de plataforma y la migración.");
    revalidatePath("/superadmin/planes");
    revalidatePath("/dashboard/suscripcion");
    return { message: "Plan actualizado. La modificación quedó registrada en auditoría." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo actualizar el plan." };
  }
}
