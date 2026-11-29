import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { bucket } from "@/modules/book/model";
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { scope, client } = await requireScope().then(async (scope) => ({
    scope,
    client: await serverClient(),
  }));
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 404 });
  const { data } = await client
    .from("book_versions")
    .select("id,path,file_name")
    .eq("id", id.data)
    .eq("consortium_id", scope.consortium_id)
    .maybeSingle();
  if (!data) return new Response(null, { status: 404 });
  const download = request.nextUrl.searchParams.get("modo") === "descarga";
  const { error } = await client.rpc("book_access", {
    target: data.id,
    purpose: download ? "descarga" : "vista",
  });
  if (error) return new Response(null, { status: 404 });
  const signed = await client.storage
    .from(bucket)
    .createSignedUrl(data.path, 60, {
      download: download ? data.file_name : false,
    });
  if (signed.error) return new Response(null, { status: 404 });
  return NextResponse.redirect(signed.data.signedUrl, {
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
