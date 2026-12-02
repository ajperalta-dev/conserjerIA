import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const scope = await requireScope(),
    db = await serverClient(),
    { id } = await params;
  const { data: f } = await db
    .from("community_files")
    .select("*")
    .eq("id", id)
    .eq("consortium_id", scope.consortium_id)
    .maybeSingle();
  if (!f) return new Response(null, { status: 404 });
  const audit = await db.rpc("community_command", {
    cid: scope.consortium_id,
    op: "file_access",
    p: { id },
  });
  if (audit.error) return new Response(null, { status: 403 });
  const result = await db.storage
    .from("community")
    .createSignedUrl(f.path, 60, {
      download:
        new URL(request.url).searchParams.get("inline") === "1" &&
        f.mime.startsWith("image/")
          ? false
          : f.name,
    });
  if (result.error || !result.data) return new Response(null, { status: 403 });
  return Response.redirect(result.data.signedUrl, 303);
}
