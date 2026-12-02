export type BillInstruction = {
  id: string;
  consortiumId: string;
  amountCents: string;
  currency: "ARS";
  serviceCode: string;
  idempotencyKey: string;
  scheduledOn?: string;
};
export type BillConfirmation = {
  id: string;
  consortiumId: string;
  amountCents: string;
  currency: string;
  status: "pending" | "confirmed" | "failed";
  live: boolean;
  reference: string;
};
export interface BillPaymentProvider {
  readonly id: string;
  readonly capabilities: { direct: boolean; scheduled: boolean; live: boolean };
  execute(input: BillInstruction): Promise<BillConfirmation>;
  schedule(input: BillInstruction): Promise<BillConfirmation>;
  lookup(id: string): Promise<BillConfirmation>;
}
export class MockBillPaymentProvider implements BillPaymentProvider {
  readonly id = "mock-demo";
  readonly capabilities = { direct: true, scheduled: true, live: false };
  private results = new Map<string, BillConfirmation>();
  constructor(
    private scenario: "pending" | "confirmed" | "failed" = "pending",
  ) {}
  async execute(i: BillInstruction) {
    const existing = this.results.get(i.idempotencyKey);
    if (existing) {
      if (
        existing.id !== i.id ||
        existing.amountCents !== i.amountCents ||
        existing.consortiumId !== i.consortiumId
      )
        throw Error("Clave idempotente reutilizada");
      return existing;
    }
    const r: BillConfirmation = {
      id: i.id,
      consortiumId: i.consortiumId,
      amountCents: i.amountCents,
      currency: i.currency,
      status: this.scenario,
      live: false,
      reference: "DEMO-" + i.id,
    };
    this.results.set(i.idempotencyKey, r);
    return r;
  }
  async schedule(i: BillInstruction) {
    if (!i.scheduledOn) throw Error("Falta fecha");
    return this.execute(i);
  }
  async lookup(id: string) {
    const result = [...this.results.values()].find((r) => r.id === id);
    if (!result) throw Error("No encontrado");
    return result;
  }
}
export function verifiedBillPayment(c: BillConfirmation, i: BillInstruction) {
  if (
    c.id !== i.id ||
    c.consortiumId !== i.consortiumId ||
    c.currency !== "ARS" ||
    BigInt(c.amountCents) !== BigInt(i.amountCents) ||
    !c.reference ||
    !c.live
  )
    throw Error("Confirmación incompatible o de demostración");
  return c.status === "confirmed";
}
// No adapter is enabled until its outgoing bill-payment API and tenant authorization are certified.
export const realBillPaymentProviders: readonly BillPaymentProvider[] = [];
