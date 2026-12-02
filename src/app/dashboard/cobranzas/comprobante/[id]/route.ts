import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const scope = await requireScope(),
    client = await serverClient(),
    { id } = await params;
  const { data: p } = await client
    .from("payment_proofs")
    .select("*")
    .eq("id", id)
    .eq("consortium_id", scope.consortium_id)
    .maybeSingle();
  if (!p) return new Response(null, { status: 404 });
  const audit = await client.rpc("collection_access", {
    cid: scope.consortium_id,
    kind: "proof",
    resource: id,
  });
  if (audit.error) return new Response(null, { status: 403 });
  const { data, error } = await client.storage
    .from("payment-proofs")
    .createSignedUrl(p.object_path, 60);
  if (error || !data) return new Response(null, { status: 404 });
  return Response.redirect(data.signedUrl, 303);
}
