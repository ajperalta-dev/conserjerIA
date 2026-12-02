import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const scope = await requireScope(),
    client = await serverClient(),
    { id } = await params;
  const { data: f } = await client
    .from("operation_files")
    .select("*")
    .eq("id", id)
    .eq("consortium_id", scope.consortium_id)
    .maybeSingle();
  if (!f) return new Response(null, { status: 404 });
  const audit = await client.rpc("operations_command", {
    cid: scope.consortium_id,
    op: "file_access",
    p: { id },
  });
  if (audit.error) return new Response(null, { status: 403 });
  const { data, error } = await client.storage
    .from("operations")
    .createSignedUrl(f.path, 60, { download: f.name });
  if (error || !data) return new Response(null, { status: 403 });
  return Response.redirect(data.signedUrl, 303);
}
