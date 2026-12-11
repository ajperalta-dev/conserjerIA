"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
import { cents } from "@/modules/finance/engine";
import { validateBookFile } from "@/modules/book/validate-file";
import { operations, portalUrl, validCbu, validCuit } from "./model";
import type { Json } from "@/types/database";
import type { ActionResult } from "@/modules/properties/actions";
import { assertPlanFeature } from "@/modules/saas/access";
export async function payableAction(
  _: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const scope = await requireScope(),
    client = await serverClient();
  try {
    await assertPlanFeature("suppliers.manage", scope.consortium_id);
    const op = operations.parse(form.get("operation")),
      p: Record<string, Json> = {};
    for (const [key, value] of form) {
      if (
        [
          "operation",
          "file",
          "amount",
          "net",
          "tax",
          "tariff",
          "threshold",
          "rule",
        ].includes(key) ||
        value instanceof File
      )
        continue;
      if (typeof value !== "string" || value.length > 2000)
        throw Error("Campo demasiado extenso");
      p[key] = value;
      if (
        (key === "id" || key.endsWith("_id") || key === "request_key") &&
        value
      )
        z.uuid().parse(value);
      if (
        (key.endsWith("_on") || key === "period" || key === "valid_until") &&
        value
      )
        z.iso.date().parse(value);
    }
    for (const [key, dest] of [
      ["amount", "amount_cents"],
      ["net", "net_cents"],
      ["tax", "tax_cents"],
      ["tariff", "tariff_cents"],
      ["threshold", "threshold_cents"],
    ]) {
      if (form.has(key)) {
        const n = cents(String(form.get(key)));
        if (n < 0n || n > 9000000000000n) throw Error("Importe inválido");
        p[dest] = n.toString();
      }
    }
    if (p.cuit && !validCuit(String(p.cuit)))
      throw Error("CUIT inválido: revisá el dígito verificador.");
    if (p.cbu && !validCbu(String(p.cbu)))
      throw Error("CBU inválido: revisá sus 22 dígitos.");
    if (form.has("portal_url"))
      p.portal_url = portalUrl(String(form.get("portal_url")));
    if (op === "export_bill")
      p.rule = JSON.parse(String(form.get("rule"))) as Json;
    p.recurring = form.get("recurring") === "on";
    if(op==="confirm_external"&&form.get("attestation")!=="on")throw Error("Confirmá la verificación del comprobante externo.");
    const file = form.get("file");
    if (file instanceof File && file.size > 0) {
      const claims = await client.auth.getClaims();
      if (scope.role !== "ADMIN" || claims.data?.claims.aal !== "aal2")
        throw Error("La carga requiere ADMIN y MFA.");
      const checked = await validateBookFile(file);
      if (
        !["application/pdf", "image/png", "image/jpeg"].includes(checked.mime)
      )
        throw Error("Adjuntá PDF, PNG o JPG.");
      const supplierId = z.uuid().parse(form.get("supplier_id"));
      const { data: supplier } = await client
        .from("suppliers")
        .select("reference_id")
        .eq("id", supplierId)
        .eq("consortium_id", scope.consortium_id)
        .single();
      if (!supplier) throw Error("Proveedor no autorizado.");
      const category =
        op === "confirm_external"
          ? "comprobantes"
          : op === "contract"
            ? "contratos"
            : op === "quote"
              ? "presupuestos"
              : "facturas";
      const doc = await client
        .from("book_documents")
        .insert({
          consortium_id: scope.consortium_id,
          title: checked.name,
          category,
          reference_id: supplier.reference_id,
          folder: "Proveedores",
          tags: [],
        })
        .select("id")
        .single();
      if (doc.error || !doc.data) throw Error("No se pudo crear el documento.");
      const version = randomUUID(),
        path = scope.consortium_id + "/" + doc.data.id + "/" + version;
      const upload = await client.storage
        .from("building-book")
        .upload(path, checked.bytes, {
          contentType: checked.mime,
          upsert: false,
        });
      if (upload.error) throw Error("Falló la carga del documento privado.");
      const saved = await client
        .from("book_versions")
        .insert({
          id: version,
          document_id: doc.data.id,
          consortium_id: scope.consortium_id,
          path,
          mime: checked.mime,
          file_name: checked.name,
          size_bytes: checked.bytes.byteLength,
        });
      if (saved.error) throw Error("No se pudo guardar la versión.");
      if (op === "confirm_external") p.proof_version_id = version;
      else p.document_id = doc.data.id;
    }
    const { data, error } = await client.rpc("payable_command", {
      cid: scope.consortium_id,
      op,
      p,
    });
    if (error)
      throw Error(
        error.code === "23505"
          ? "Registro duplicado: revisá CUIT, factura, referencia o pago."
          : error.code === "42501"
            ? "Sin permiso suficiente o MFA sin verificar."
            : error.message.slice(0, 230),
      );
    revalidatePath("/dashboard", "layout");
    return {
      message: "Operación registrada.",
      ...(["supplier", "service", "bill", "request"].includes(op)
        ? {
            href:
              "/dashboard/servicios-y-pagos/" +
              (op === "supplier"
                ? "proveedor/"
                : op === "bill"
                  ? "factura/"
                  : op === "service"
                    ? "servicio/"
                    : "cotizacion/") +
              data,
          }
        : {}),
    };
  } catch (e) {
    return {
      error:
        e instanceof z.ZodError
          ? "Revisá los identificadores y fechas."
          : e instanceof Error
            ? e.message
            : "No se pudo completar.",
    };
  }
}
