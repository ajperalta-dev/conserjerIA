"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
import { cents } from "./engine";
import type { ActionResult } from "@/modules/properties/actions";
import type { Json } from "@/types/database";
import { assertPlanFeature } from "@/modules/saas/access";
export async function financeAction(
  _: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const scope = await requireScope();
  const client = await serverClient();
  const operations = [
    "category",
    "budget",
    "duplicate",
    "budget_items",
    "expense",
    "settlement",
    "calculate",
    "transition",
    "entry",
    "interest",
    "plan",
  ];
  const operation = String(form.get("operation"));
  if (!operations.includes(operation)) return { error: "Operación inválida." };
  let payload: Record<string, unknown>;
  try {
    await assertPlanFeature("expenses.manage", scope.consortium_id);
    payload = form.get("payload")
      ? JSON.parse(String(form.get("payload")))
      : Object.fromEntries(form);
    if (form.has("amount"))
      payload.amount_cents = cents(String(form.get("amount"))).toString();
    if (operation === "entry" && !payload.request_key)
      throw Error("Falta la clave del movimiento.");
    if (payload.id && !z.uuid().safeParse(payload.id).success)
      throw Error("Identificador inválido.");
    if (["budget_items", "expense"].includes(operation)) {
      const parsed = z
        .array(
          z.object({
            category_id: z.uuid(),
            concept: z.string().trim().min(1).max(160),
            amount_cents: z.string().regex(/^-?[1-9]\d*$/),
            periodicity: z.enum(["MONTHLY", "ONCE"]),
            expense_date: z.iso.date(),
            ordinary: z.boolean(),
            habitual: z.boolean(),
            fixed: z.boolean(),
            scope: z.enum(["COMMON", "INDIVIDUAL"]),
            component: z.enum([
              "EXPENSE",
              "RESERVE",
              "PARTICULAR",
              "DISCOUNT",
              "ADJUSTMENT",
              "CREDIT_NOTE",
            ]),
            responsibility: z.string().trim().min(1).max(2000),
            supplier_id: z.uuid().nullable(),
            document_id: z.uuid().nullable(),
            rule: z.object({
              method: z.enum([
                "COEFFICIENT",
                "AREA",
                "EQUAL",
                "CONSUMPTION",
                "CUSTOM",
              ]),
              weights: z.record(
                z.uuid(),
                z.string().regex(/^\d+(\.\d{1,6})?$/),
              ),
              excluded: z.array(z.uuid()),
              reason: z.string().max(2000),
            }),
          }),
        )
        .min(1)
        .max(200)
        .safeParse(payload.items);
      if (!parsed.success)
        throw Error(
          "Revisá importes, fechas, categorías y reglas de los conceptos.",
        );
      payload.items = parsed.data;
    }
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Datos inválidos.",
    };
  }
  const { data, error } = await client.rpc("finance_command", {
    cid: scope.consortium_id,
    operation,
    payload: payload as Json,
  });
  if (error)
    return {
      error:
        error.code === "23505"
          ? "Ya existe una liquidación activa para ese período o una operación con esa clave."
          : error.code === "42501"
            ? "Se requiere ADMIN del consorcio con MFA verificado."
            : error.message.slice(0, 240),
    };
  revalidatePath("/dashboard", "layout");
  return {
    message: "Operación registrada.",
    ...(["budget", "duplicate", "settlement"].includes(operation)
      ? {
          href:
            "/dashboard/expensas/" +
            (operation === "settlement" ? "liquidacion" : "presupuesto") +
            "/" +
            data,
        }
      : {}),
  };
}
