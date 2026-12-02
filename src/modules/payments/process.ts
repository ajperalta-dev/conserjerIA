import "server-only";
import { createHash } from "node:crypto";
import { configuredAccount, MercadoPagoProvider } from "./mercadopago";
import { paymentService } from "./service";
import { netPayment } from "./reconcile";
export async function verifyPayment(cid: string, id: string) {
  const account = configuredAccount(cid);
  if (!account) throw Error("Cuenta no habilitada.");
  const payment = await new MercadoPagoProvider(
    account,
    process.env.APP_URL ?? "",
    cid,
  ).getPayment(id);
  const db = paymentService();
  const { data: intent, error } = await db
    .from("payment_intents")
    .select("*")
    .eq("id", payment.reference)
    .eq("consortium_id", cid)
    .single();
  if (error || !intent) throw Error("Referencia no autorizada.");
  netPayment(payment, {
    id: intent.id,
    collectorId: account.collectorId,
    cents: String(intent.amount_cents),
    live: account.mode === "live",
  });
  const event_key = createHash("sha256")
    .update(JSON.stringify(payment))
    .digest("hex");
  const result = await db.rpc("collection_verified", {
    cid,
    p: { ...payment, event_key },
  });
  if (result.error) throw Error("No se pudo aplicar el evento verificado.");
  return result.data;
}
