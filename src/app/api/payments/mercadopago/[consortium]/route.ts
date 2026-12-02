import { z } from "zod";
import {
  configuredAccount,
  validSignature,
} from "@/modules/payments/mercadopago";
import { verifyPayment } from "@/modules/payments/process";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ consortium: string }> },
) {
  const { consortium } = await params;
  if (!z.uuid().safeParse(consortium).success)
    return new Response(null, { status: 404 });
  const account = configuredAccount(consortium);
  if (!account) return new Response(null, { status: 503 });
  const id = new URL(request.url).searchParams.get("data.id") ?? "";
  if (
    !validSignature(
      id,
      request.headers.get("x-request-id") ?? "",
      request.headers.get("x-signature") ?? "",
      account.webhookSecret,
    )
  )
    return new Response(null, { status: 401 });
  // Only canonical payment resources are processed; browser redirects never write the ledger.
  if (!/^\d{1,30}$/.test(id)) return new Response(null, { status: 400 });
  try {
    await verifyPayment(consortium, id);
    return Response.json({ received: true });
  } catch {
    return Response.json(
      { error: "Evento pendiente de verificación; reintentar." },
      { status: 503 },
    );
  }
}
