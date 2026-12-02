"use server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { validateBookFile } from "@/modules/book/validate-file";
import { cents } from "@/modules/finance/engine";
import type { Json } from "@/types/database";
import type { ActionResult } from "@/modules/properties/actions";
import { pushEndpoint } from "./model";
export async function communityAction(
  _: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const scope = await requireScope(),
    db = await serverClient();
  try {
    const op = z
      .enum([
        "preferences",
        "read",
        "template",
        "announcement",
        "cancel_announcement",
        "assembly",
        "elector",
        "attendance",
        "open_assembly",
        "open_ballot",
        "close_assembly",
        "close_ballot",
        "vote",
        "decision",
        "decision_state",
        "area",
        "area_toggle",
        "reserve",
        "approve_reservation",
        "cancel_reservation",
        "event",
        "file",
        "retry_delivery",
      ])
      .parse(form.get("operation"));
    const p: Record<string, Json> = {};
    for (const [key, v] of form) {
      if (
        v instanceof File ||
        key === "operation" ||
        key.startsWith("$ACTION") ||
        ["roles", "channels", "weekdays"].includes(key)
      )
        continue;
      if (v.length > 10000) throw Error("Campo demasiado extenso.");
      p[key] = v;
      if ((key === "id" || key.endsWith("_id") || key === "request_key") && v)
        z.uuid().parse(v);
    }
    for (const key of ["roles", "channels"])
      if (form.has(key) || ["assembly", "announcement"].includes(op))
        p[key] = form.getAll(key).map(String);
    if (op === "area") {
      p.weekdays = String(form.get("weekdays"))
        .split(",")
        .map((s) => Number(s.trim()));
      p.price_cents = cents(String(form.get("price"))).toString();
      p.deposit_cents = cents(String(form.get("deposit"))).toString();
      p.approval_required = form.get("approval_required") === "on";
    }
    if (["starts_at", "ends_at", "publish_at"].some((k) => form.has(k))) {
      for (const key of ["starts_at", "ends_at", "publish_at"]) {
        const raw = String(form.get(key) ?? "");
        if (!raw) continue;
        const time = raw.length === 16 ? raw + ":00-03:00" : raw;
        const parsed = new Date(time);
        if (!Number.isFinite(parsed.getTime()))
          throw Error("Fecha u hora inválida");
        p[key] = raw.length === 16 ? raw : parsed.toISOString();
      }
    }
    if (op === "assembly")
      p.strict_majority = form.get("strict_majority") === "on";
    if (op === "preferences") {
      for (const key of ["internal", "email", "push", "whatsapp"])
        p[key] = form.get(key) === "on";
      p.consent_text =
        "Preferencias y consentimiento expreso por canal, versión 1.";
      if (form.get("subscription")) {
        const sub = z
          .object({
            endpoint: z.string().url().max(2000),
            keys: z.object({
              p256dh: z.string().max(200),
              auth: z.string().max(100),
            }),
          })
          .parse(JSON.parse(String(form.get("subscription"))));
        if (!pushEndpoint(sub.endpoint))
          throw Error("Servicio push no admitido.");
        p.subscription = sub;
      } else {
        const { data } = await db
          .from("community_preferences")
          .select("subscription")
          .eq("consortium_id", scope.consortium_id)
          .eq("user_id", scope.userId)
          .maybeSingle();
        p.subscription = data?.subscription ?? null;
      }
    }
    if (op === "file") {
      const file = await validateBookFile(form.get("file"));
      if (!["application/pdf", "image/png", "image/jpeg"].includes(file.mime))
        throw Error("Adjuntá PDF o imagen.");
      const id = randomUUID(),
        path = scope.consortium_id + "/" + id;
      const result = await db.storage
        .from("community")
        .upload(path, file.bytes, { contentType: file.mime, upsert: false });
      if (result.error) throw Error("No se pudo cargar el archivo privado.");
      p.id = id;
      p.path = path;
      p.name = file.name;
      p.mime = file.mime;
    }
    const { data, error } = await db.rpc("community_command", {
      cid: scope.consortium_id,
      op,
      p,
    });
    if (error)
      throw Error(
        error.code === "23P01"
          ? "El espacio ya está reservado en ese horario."
          : error.code === "23505"
            ? "La operación o el voto ya están registrados."
            : error.code === "42501"
              ? "Sin permiso o MFA requerido."
              : error.message.slice(0, 240),
      );
    revalidatePath("/dashboard", "layout");
    return {
      message: "Operación registrada.",
      ...(["announcement", "assembly", "area"].includes(op)
        ? {
            href:
              "/dashboard/comunidad/" +
              (op === "announcement"
                ? "aviso/"
                : op === "assembly"
                  ? "asamblea/"
                  : "espacio/") +
              data,
          }
        : {}),
    };
  } catch (e) {
    return {
      error:
        e instanceof z.ZodError
          ? "Revisá datos e identificadores."
          : e instanceof Error
            ? e.message
            : "No se pudo completar.",
    };
  }
}

export async function dispatchCommunityAction(): Promise<ActionResult> {
  const scope = await requireScope(),
    db = await serverClient(),
    claims = await db.auth.getClaims();
  if (scope.role !== "ADMIN" || claims.data?.claims.aal !== "aal2")
    return { error: "ADMIN con MFA requerido." };
  try {
    const { dispatchCommunity } = await import("./delivery");
    const result = await dispatchCommunity(scope.consortium_id);
    revalidatePath("/dashboard/comunidad");
    return {
      message:
        result.blocked ??
        "Resultados registrados: " +
          result.processed +
          ". Revisá aceptación y entrega por separado.",
    };
  } catch {
    return {
      error:
        "No se pudo procesar la cola; verificá configuración del servidor.",
    };
  }
}
