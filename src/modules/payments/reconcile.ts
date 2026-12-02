import type { VerifiedPayment } from "./provider";
export function netPayment(
  payment: VerifiedPayment,
  expected: { id: string; collectorId: string; cents: string; live: boolean },
) {
  if (
    payment.reference !== expected.id ||
    payment.collectorId !== expected.collectorId ||
    payment.currency !== "ARS" ||
    payment.live !== expected.live ||
    BigInt(payment.cents) !== BigInt(expected.cents)
  )
    throw Error(
      "El pago no coincide con el consorcio, importe, moneda o entorno.",
    );
  const refund = BigInt(payment.refundedCents);
  if (
    refund < 0n ||
    refund > BigInt(payment.cents) ||
    !Number.isFinite(Date.parse(payment.updatedAt))
  )
    throw Error("Pago verificable inválido.");
  return payment.status === "approved" ? BigInt(payment.cents) - refund : 0n;
}
