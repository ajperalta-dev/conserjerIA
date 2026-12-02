import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { textPdf } from "@/modules/finance/pdf";
import { money } from "@/modules/finance/engine";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const scope = await requireScope(),
    client = await serverClient(),
    { id } = await params;
  const { data: p } = await client
    .from("payments")
    .select("*")
    .eq("id", id)
    .eq("consortium_id", scope.consortium_id)
    .maybeSingle();
  if (!p) {
    const { data: e } = await client
      .from("external_payments")
      .select("*")
      .eq("id", id)
      .eq("consortium_id", scope.consortium_id)
      .maybeSingle();
    if (!e) return new Response("Recibo no disponible.", { status: 404 });
    const audit = await client.rpc("collection_access", {
      cid: scope.consortium_id,
      kind: "external",
      resource: id,
    });
    if (audit.error) return new Response(null, { status: 403 });
    return new Response(
      new Uint8Array(
        textPdf([
          "ConserjerIA · Recibo de cobranza externa",
          scope.consortiumName,
          "Recibo " + e.id,
          "Obligación " + e.charge_id,
          "Unidad " + e.unit_id,
          "Importe " + money(BigInt(e.amount_cents)),
          "Referencia " + e.reference,
          "Verificado por administración " + e.created_at,
          "Documento de cobranza. No constituye factura fiscal.",
        ]),
      ),
      {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition":
            'attachment; filename="recibo-' + e.id + '.pdf"',
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
  if (p.applied_cents <= 0)
    return new Response("Recibo no disponible.", { status: 404 });
  const { data: i } = await client
    .from("payment_intents")
    .select("*")
    .eq("id", p.intent_id)
    .single();
  if (!i || !i.live)
    return new Response("Recibo no disponible.", { status: 404 });
  const audit = await client.rpc("collection_access", {
    cid: scope.consortium_id,
    kind: "receipt",
    resource: id,
  });
  if (audit.error) return new Response(null, { status: 403 });
  const bytes = textPdf([
    "ConserjerIA · Recibo de cobranza",
    scope.consortiumName,
    "Recibo " + p.id,
    "Obligación " + i.charge_id,
    "Unidad " + i.unit_id,
    "Mercado Pago " + p.provider_id,
    "Importe recibido neto de reversiones: " + money(BigInt(p.applied_cents)),
    "Estado " + p.status,
    "Verificado " + p.provider_updated_at,
    "Documento de cobranza. No constituye factura fiscal.",
  ]);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="recibo-' + p.id + '.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
