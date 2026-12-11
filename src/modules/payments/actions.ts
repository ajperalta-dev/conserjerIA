"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { cents } from "@/modules/finance/engine";
import type { ActionResult } from "@/modules/properties/actions";
import type { Json } from "@/types/database";
import { configuredAccount, MercadoPagoProvider } from "./mercadopago";
import { paymentService } from "./service";
import { verifyPayment } from "./process";
import { assertPlanFeature } from "@/modules/saas/access";

export async function paymentAction(
  _: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const scope = await requireScope(),
    client = await serverClient();
  let href: string | undefined;
  try {
    await assertPlanFeature("collections.basic", scope.consortium_id);
    const op = z
      .enum([
        "checkout",
        "proof",
        "external",
        "mandate",
        "cancel_mandate",
        "reject_proof",
        "sync",
      ])
      .parse(form.get("operation"));
    if (op === "mandate")
      await assertPlanFeature("collections.recurring", scope.consortium_id);
    if (op === "sync") {
      const id = z.uuid().parse(form.get("id"));
      const { data: i } = await client
        .from("payment_intents")
        .select("id")
        .eq("id", id)
        .eq("consortium_id", scope.consortium_id)
        .single();
      if (!i) throw Error("Enlace no autorizado.");
      const { data: ps, error } = await client
        .from("payments")
        .select("provider_id")
        .eq("intent_id", id);
      if (error || !ps?.length)
        throw Error(
          "Todavía no hay un pago notificado. El proveedor reintentará el webhook.",
        );
      for (const p of ps)
        await verifyPayment(scope.consortium_id, p.provider_id);
      revalidatePath("/dashboard", "layout");
      return { message: "Estado verificado con Mercado Pago." };
    }
    const payload: Record<string, Json | undefined> = {};
    if (op === "cancel_mandate" || op === "reject_proof")
      payload.id = z.uuid().parse(form.get("id"));
    else {
      const amount = cents(String(form.get("amount"))).toString();
      if (BigInt(amount) <= 0n) throw Error("El importe debe ser positivo.");
      payload.amount_cents = amount;
      if (op === "mandate") {
        payload.unit_id = z.uuid().parse(form.get("unit_id"));
        payload.limit_cents = cents(String(form.get("limit"))).toString();
        if (form.get("consent") !== "on")
          throw Error("Es necesaria una autorización expresa.");
        payload.consent =
          "Solicitud de alta: importe mensual fijo ARS " +
          String(form.get("amount")) +
          "; límite ARS " +
          String(form.get("limit")) +
          ". Sin activación ni débito hasta habilitación del proveedor. Versión 1.";
      } else payload.charge_id = z.uuid().parse(form.get("charge_id"));
    }
    if (op === "checkout") {
      const account = configuredAccount(scope.consortium_id);
      if (!account)
        throw Error(
          "Mercado Pago todavía no está configurado para este consorcio. Podés transferir y cargar un comprobante.",
        );
      const origin = new URL(process.env.APP_URL ?? "");
      if (origin.protocol !== "https:")
        throw Error(
          "Checkout requiere APP_URL público con HTTPS y un webhook accesible.",
        );
      const service = paymentService();
      payload.provider = "mercadopago";
      payload.collector_id = account.collectorId;
      payload.live = account.mode === "live";
      const { data: id, error } = await client.rpc("collection_command", {
        cid: scope.consortium_id,
        op: "intent",
        p: payload as Json,
      });
      if (error || !id)
        throw Error(error?.message ?? "No se pudo crear el checkout.");
      const { data: intent } = await client
        .from("payment_intents")
        .select("*")
        .eq("id", id)
        .single();
      if (!intent) throw Error("Obligación no disponible.");
      if (intent.checkout_url) href = intent.checkout_url;
      else {
        const provider = new MercadoPagoProvider(
          account,
          origin.origin,
          scope.consortium_id,
        );
        const checkout = await provider.createCheckout({
          intentId: id,
          chargeId: intent.charge_id,
          cents: String(intent.amount_cents),
          expiresAt: intent.expires_at,
        });
        const result = await service
          .from("payment_intents")
          .update({
            provider_reference: checkout.id,
            checkout_url: checkout.url,
            state: "ready",
          })
          .eq("id", id)
          .eq("consortium_id", scope.consortium_id);
        if (result.error)
          throw Error(
            "No se pudo guardar el enlace. Reintentá con el mismo importe.",
          );
        href = checkout.url;
      }
    } else {
      if (op === "external") {
        payload.reference = z
          .string()
          .trim()
          .min(3)
          .max(200)
          .parse(form.get("reference"));
        payload.request_key = z.uuid().parse(form.get("request_key"));
        if (form.get("entry_id"))
          payload.entry_id = z.uuid().parse(form.get("entry_id"));
        if (form.get("proof_id"))
          payload.proof_id = z.uuid().parse(form.get("proof_id"));
      }
      if (op === "proof") {
        const file = form.get("file");
        if (
          !(file instanceof File) ||
          file.size < 8 ||
          file.size > 5 * 1024 * 1024
        )
          throw Error("Adjuntá PDF, PNG o JPG de hasta 5 MB.");
        const bytes = new Uint8Array(await file.arrayBuffer());
        const valid =
          (file.type === "application/pdf" &&
            Buffer.from(bytes.slice(0, 5)).toString() === "%PDF-") ||
          (file.type === "image/png" &&
            Buffer.from(bytes.slice(0, 8)).toString("hex") ===
              "89504e470d0a1a0a") ||
          (file.type === "image/jpeg" &&
            bytes[0] === 255 &&
            bytes[1] === 216 &&
            bytes[2] === 255);
        if (!valid)
          throw Error(
            "El contenido del comprobante no coincide con un formato admitido.",
          );
        const id = randomUUID(),
          path =
            scope.consortium_id +
            "/" +
            scope.userId +
            "/" +
            payload.charge_id +
            "/" +
            id;
        payload.id = id;
        payload.object_path = path;
        payload.reference = z
          .string()
          .trim()
          .min(1)
          .max(200)
          .parse(form.get("reference"));
        const upload = await client.storage
          .from("payment-proofs")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (upload.error) throw Error("No se pudo cargar el comprobante.");
      }
      const { error } = await client.rpc("collection_command", {
        cid: scope.consortium_id,
        op,
        p: payload as Json,
      });
      if (error)
        throw Error(
          error.code === "42501"
            ? "Sin permiso. La verificación externa requiere ADMIN con MFA."
            : error.message.slice(0, 200),
        );
    }
    revalidatePath("/dashboard", "layout");
    return {
      message:
        op === "mandate"
          ? "Solicitud registrada. Aún no se realizarán débitos."
          : op === "proof"
            ? "Comprobante pendiente de verificación. No modifica la deuda."
            : "Operación registrada.",
      href,
    };
  } catch (error) {
    return {
      error:
        error instanceof z.ZodError
          ? "Revisá los datos del formulario."
          : error instanceof Error
            ? error.message
            : "No se pudo completar la operación.",
    };
  }
}
