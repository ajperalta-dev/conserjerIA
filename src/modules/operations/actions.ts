"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
import { validateBookFile } from "@/modules/book/validate-file";
import { cents } from "@/modules/finance/engine";
import type { Json } from "@/types/database";
import type { ActionResult } from "@/modules/properties/actions";
import { assertPlanFeature } from "@/modules/saas/access";
export async function operationAction(
  _: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const scope = await requireScope(),
    client = await serverClient();
  try {
    await assertPlanFeature("maintenance.manage", scope.consortium_id);
    const op = z
      .enum([
        "asset",
        "pause_plan",
        "ticket",
        "comment",
        "assign",
        "transition",
        "confirm",
        "plan",
        "complete_run",
        "work_link",
        "file",
      ])
      .parse(form.get("operation"));
    const p: Record<string, Json> = {};
    for (const [key, value] of form) {
      if (
        value instanceof File ||
        key === "operation" ||
        key.startsWith("$ACTION")
      )
        continue;
      if (value.length > 4000) throw Error("Campo demasiado largo");
      p[key] = value;
      if ((key === "id" || key.endsWith("_id")) && value) z.uuid().parse(value);
      if (key.endsWith("_on") || key.endsWith("_until"))
        if (value) z.iso.date().parse(value);
    }
    if (op === "plan") {
      p.checklist = z
        .array(z.string().trim().min(1).max(300))
        .min(1)
        .max(100)
        .parse(
          String(form.get("checklist"))
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      p.estimated_cents = cents(String(form.get("estimate"))).toString();
      p.certificate_required = form.get("certificate_required") === "on";
    }
    if (op === "complete_run")
      p.checks = JSON.parse(String(form.get("checks"))) as Json;
    if (op === "file") {
      const f = await validateBookFile(form.get("file"));
      if (!["image/png", "image/jpeg", "application/pdf"].includes(f.mime))
        throw Error("Adjuntá PDF, PNG o JPG.");
      const id = randomUUID(),
        resource = z
          .uuid()
          .parse(form.get("asset_id") || form.get("ticket_id")),
        path = scope.consortium_id + "/" + resource + "/" + id;
      const { error } = await client.storage
        .from("operations")
        .upload(path, f.bytes, { contentType: f.mime, upsert: false });
      if (error) throw Error("No se pudo cargar el archivo privado.");
      p.id = id;
      p.path = path;
      p.name = f.name;
      p.mime = f.mime;
    }
    const { data, error } = await client.rpc("operations_command", {
      cid: scope.consortium_id,
      op,
      p,
    });
    if (error)
      throw Error(
        error.code === "42501"
          ? "Se requiere un rol autorizado y MFA para esta operación."
          : error.message.slice(0, 220),
      );
    revalidatePath("/dashboard", "layout");
    return {
      message: "Operación registrada.",
      ...(["asset", "ticket"].includes(op)
        ? {
            href:
              "/dashboard/mantenimiento/" +
              (op === "asset" ? "activo/" : "incidencia/") +
              data,
          }
        : {}),
    };
  } catch (e) {
    return {
      error:
        e instanceof z.ZodError
          ? "Revisá identificadores, fechas y checklist."
          : e instanceof Error
            ? e.message
            : "No se pudo guardar.",
    };
  }
}
