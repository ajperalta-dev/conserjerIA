"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { bookPath, bucket, categories, markerKinds } from "./model";
import { validateBookFile } from "./validate-file";
import type { ActionResult } from "@/modules/properties/actions";
const uuid = z.uuid();
const optionalId = z
  .union([uuid, z.literal("")])
  .transform((value) => value || null);
const title = z.string().trim().min(1).max(160);
export async function saveBook(
  _: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const scope = await requireScope();
  const client = await serverClient();
  const { data } = await client.auth.getClaims();
  if (scope.role !== "ADMIN" || data?.claims.aal !== "aal2")
    return {
      error: "Ingresá como administrador y verificá MFA desde tu cuenta.",
    };
  const consortium_id = scope.consortium_id;
  const id = uuid.safeParse(form.get("id"));
  const values = Object.fromEntries(form);
  const operation = form.get("operation");
  let error;
  if (operation === "create" || operation === "edit") {
    const input = z
      .object({
        title,
        category: z.enum(Object.keys(categories)),
        folder: z.string().trim().max(160),
        tags: z.string().max(500),
        expires_on: z.union([z.iso.date(), z.literal("")]),
        unit_id: optionalId,
        reference_id: optionalId,
      })
      .safeParse(values);
    if (!input.success) return { error: "Revisá los datos del documento." };
    const metadata = {
      ...input.data,
      tags: [
        ...new Set(
          input.data.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        ),
      ],
      expires_on: input.data.expires_on || null,
    };
    if (operation === "create") {
      const result = await client
        .from("book_documents")
        .insert({ ...metadata, consortium_id })
        .select("id")
        .single();
      if (result.error)
        return {
          error: "No se pudo crear el documento. Revisá las asociaciones.",
        };
      revalidatePath(bookPath);
      return {
        message: "Documento creado. Cargá su primera versión.",
        href: bookPath + "/" + result.data.id,
      };
    }
    if (!id.success) return { error: "Documento inválido." };
    ({ error } = await client
      .from("book_documents")
      .update(metadata)
      .eq("id", id.data)
      .eq("consortium_id", consortium_id)
      .select("id")
      .single());
  } else if (operation === "reference") {
    const parsed = z
      .object({
        kind: z.enum(["activo", "proveedor"]),
        name: title,
        details: z.string().trim().max(1000),
      })
      .safeParse(values);
    if (!parsed.success) return { error: "Revisá la ficha de referencia." };
    ({ error } = await client
      .from("book_references")
      .insert({ ...parsed.data, consortium_id }));
  } else {
    if (!id.success) return { error: "Documento o versión inválidos." };
    if (operation === "version") {
      const document = await client
        .from("book_documents")
        .select("id")
        .eq("id", id.data)
        .eq("consortium_id", consortium_id)
        .maybeSingle();
      if (!document.data) return { error: "Documento no disponible." };
      let file;
      try {
        file = await validateBookFile(form.get("file"));
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Archivo inválido." };
      }
      const version = crypto.randomUUID(),
        path = consortium_id + "/" + id.data + "/" + version;
      const upload = await client.storage
        .from(bucket)
        .upload(path, file.bytes, { contentType: file.mime, upsert: false });
      if (upload.error) return { error: "Falló la carga en Storage." };
      ({ error } = await client.from("book_versions").insert({
        id: version,
        document_id: id.data,
        consortium_id,
        path,
        mime: file.mime,
        file_name: file.name,
        size_bytes: file.bytes.byteLength,
      }));
      if (error) await client.storage.from(bucket).remove([path]);
    } else if (operation === "grant" || operation === "revoke") {
      const user = uuid.safeParse(form.get("user_id"));
      if (!user.success)
        return { error: "Seleccioná una cuenta de residente." };
      const key = { document_id: id.data, user_id: user.data, consortium_id };
      ({ error } =
        operation === "grant"
          ? await client.from("book_permissions").insert(key)
          : await client.from("book_permissions").delete().match(key));
    } else if (operation === "marker") {
      const parsed = z
        .object({
          page: z.coerce.number().int().min(1).max(10000),
          x: z.coerce.number().min(0).max(1),
          y: z.coerce.number().min(0).max(1),
          label: z.string().trim().min(1).max(120),
          floor_label: z.string().trim().max(100),
          kind: z.enum(Object.keys(markerKinds)),
          unit_id: optionalId,
          reference_id: optionalId,
        })
        .safeParse(values);
      if (
        !parsed.success ||
        (!parsed.data.unit_id && !parsed.data.reference_id)
      )
        return { error: "Marcá un punto y vinculalo a una unidad o activo." };
      if (parsed.data.reference_id) {
        const ref = await client
          .from("book_references")
          .select("id")
          .eq("id", parsed.data.reference_id)
          .eq("kind", "activo")
          .eq("consortium_id", consortium_id)
          .maybeSingle();
        if (!ref.data)
          return {
            error: "El marcador debe vincularse a un activo del consorcio.",
          };
      }
      ({ error } = await client
        .from("book_markers")
        .insert({ ...parsed.data, version_id: id.data, consortium_id }));
    } else if (operation === "remove-marker") {
      ({ error } = await client
        .from("book_markers")
        .delete()
        .eq("id", id.data)
        .eq("consortium_id", consortium_id));
    } else return { error: "Operación inválida." };
  }
  if (error)
    return {
      error: "No se pudo guardar. Revisá permisos, datos y duplicados.",
    };
  revalidatePath(bookPath, "layout");
  return { message: "Cambio guardado." };
}
