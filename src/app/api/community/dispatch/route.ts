import { timingSafeEqual } from "node:crypto";
import { dispatchCommunity } from "@/modules/community/delivery";
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET,
    actual = request.headers.get("authorization") ?? "";
  if (
    !secret ||
    Buffer.byteLength(actual) !== Buffer.byteLength("Bearer " + secret) ||
    !timingSafeEqual(Buffer.from(actual), Buffer.from("Bearer " + secret))
  )
    return new Response(null, { status: 401 });
  try {
    return Response.json(await dispatchCommunity());
  } catch {
    return Response.json(
      { error: "No se pudo procesar la cola." },
      { status: 503 },
    );
  }
}
