export type PaymentStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled"
  | "refunded"
  | "charged_back";
export type VerifiedPayment = {
  id: string;
  reference: string;
  collectorId: string;
  currency: string;
  cents: string;
  refundedCents: string;
  status: PaymentStatus;
  updatedAt: string;
  live: boolean;
};
export type Checkout = { id: string; url: string; expiresAt: string };
export interface PaymentProvider {
  readonly name: "mercadopago" | "mock";
  readonly supports: {
    qr: boolean;
    fixedRecurring: boolean;
    variableRecurring: boolean;
  };
  createCheckout(input: {
    intentId: string;
    chargeId: string;
    cents: string;
    expiresAt: string;
  }): Promise<Checkout>;
  getPayment(id: string): Promise<VerifiedPayment>;
  createMandate(input: {
    reference: string;
    email: string;
    cents: string;
    reason: string;
  }): Promise<{ id: string; url: string }>;
  cancelMandate(id: string): Promise<void>;
}
export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock" as const;
  readonly supports = {
    qr: false,
    fixedRecurring: false,
    variableRecurring: false,
  };
  async createCheckout(input: {
    intentId: string;
    expiresAt: string;
  }): Promise<Checkout> {
    return {
      id: input.intentId,
      url: "/dashboard/cobranzas#demostracion",
      expiresAt: input.expiresAt,
    };
  }
  async getPayment(): Promise<VerifiedPayment> {
    throw Error("La demostración no consulta ni acredita pagos reales.");
  }
  async createMandate(): Promise<{ id: string; url: string }> {
    throw Error("Mandato de demostración, sin débito externo.");
  }
  async cancelMandate(): Promise<void> {}
}
