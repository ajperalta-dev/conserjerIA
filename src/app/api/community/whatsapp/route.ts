import { createHmac, timingSafeEqual } from "node:crypto";
import { paymentService } from "@/modules/payments/service";
export async function GET(request: Request) {
  const u = new URL(request.url),
    token = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  if (
    !token ||
    u.searchParams.get("hub.verify_token") !== token ||
    u.searchParams.get("hub.mode") !== "subscribe"
  )
    return new Response(null, { status: 403 });
  return new Response(u.searchParams.get("hub.challenge") ?? "");
}
export async function POST(request: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return new Response(null, { status: 503 });
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 1048576)
    return new Response(null, { status: 413 });
  const signature = request.headers.get("x-hub-signature-256") ?? "",
    digest = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  if (
    !/^sha256=[a-f0-9]{64}$/.test(signature) ||
    !timingSafeEqual(Buffer.from(signature), Buffer.from(digest))
  )
    return new Response(null, { status: 401 });
  try {
    const body = JSON.parse(raw),
      db = paymentService();
    for (const entry of body.entry ?? [])
      for (const change of entry.changes ?? [])
        for (const s of change.value?.statuses ?? []) {
          if (!["delivered", "read", "failed"].includes(s.status)) continue;
          const state = s.status === "failed" ? "FAILED" : "DELIVERED";
          const result = await db
            .from("community_deliveries")
            .update({
              state,
              last_error:
                state === "FAILED" ? "Fallo confirmado por WhatsApp" : null,
              updated_at: new Date().toISOString(),
            })
            .eq("channel", "WHATSAPP")
            .eq("provider_id", String(s.id))
            .in(
              "state",
              state === "DELIVERED"
                ? ["ACCEPTED", "PROCESSING", "FAILED"]
                : ["ACCEPTED", "PROCESSING"],
            );
          if (result.error) throw Error("Error guardando confirmación");
        }
    return Response.json({ received: true });
  } catch {
    return new Response(null, { status: 503 });
  }
}
