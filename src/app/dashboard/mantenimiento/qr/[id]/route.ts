import qr from "qrcode-generator";
import { serverClient } from "@/integrations/supabase/server";
import { requireScope } from "@/modules/identity/context";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const scope = await requireScope(),
    client = await serverClient(),
    { id } = await params;
  const { data: a } = await client
    .from("assets")
    .select("id")
    .eq("id", id)
    .eq("consortium_id", scope.consortium_id)
    .maybeSingle();
  if (!a) return new Response(null, { status: 404 });
  const url = new URL(
    "/dashboard/mantenimiento/activo/" + a.id,
    process.env.APP_URL || new URL(request.url).origin,
  ).href;
  const code = qr(0, "M");
  code.addData(url);
  code.make();
  return new Response(
    code.createSvgTag({ cellSize: 4, margin: 16, scalable: true }),
    {
      headers: {
        "Content-Type": "image/svg+xml",
        "Content-Disposition": 'attachment; filename="activo-' + id + '.svg"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}
