import { createHmac, timingSafeEqual } from "node:crypto";
import { cents } from "../finance/engine";
import type {
  PaymentProvider,
  VerifiedPayment,
  PaymentStatus,
} from "./provider";
export type Account = {
  accessToken: string;
  webhookSecret: string;
  collectorId: string;
  mode: "sandbox" | "live";
  recurring?: boolean;
};
export function configuredAccount(cid: string): Account | null {
  const raw = process.env.MP_ACCOUNTS_JSON;
  if (!raw) return null;
  let accounts: Record<string, Account>;
  try {
    accounts = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!accounts || typeof accounts !== "object") return null;
  const value = accounts[cid];
  if (
    !value ||
    !value.accessToken ||
    !value.collectorId ||
    !value.webhookSecret
  )
    return null;
  if (value.mode !== "sandbox" && value.mode !== "live") return null;
  if (value.mode === "live" && process.env.PAYMENTS_LIVE_ENABLED !== "true")
    return null;
  if (
    Object.entries(accounts).some(
      ([key, other]) => key !== cid && other?.collectorId === value.collectorId,
    )
  )
    return null;
  return value;
}
export function validSignature(
  id: string,
  requestId: string,
  header: string,
  secret: string,
  now = Date.now(),
) {
  const ts = header
    .split(",")
    .map((s) => s.trim())
    .find((s) => s.startsWith("ts="))
    ?.slice(3);
  const signatures = header
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.startsWith("v1="))
    .map((s) => s.slice(3));
  if (
    !ts ||
    !/^\d{10,13}$/.test(ts) ||
    !id ||
    !requestId ||
    requestId.length > 200
  )
    return false;
  const millis = ts.length === 13 ? Number(ts) : Number(ts) * 1000;
  if (Math.abs(now - millis) > 300000) return false;
  const digest = createHmac("sha256", secret)
    .update(
      "id:" + id.toLowerCase() + ";request-id:" + requestId + ";ts:" + ts + ";",
    )
    .digest();
  return signatures.some(
    (sig) =>
      /^[a-f0-9]{64}$/i.test(sig) &&
      timingSafeEqual(digest, Buffer.from(sig, "hex")),
  );
}
export class MercadoPagoProvider implements PaymentProvider {
  readonly name = "mercadopago" as const;
  readonly supports = {
    qr: false,
    fixedRecurring: true,
    variableRecurring: false,
  };
  constructor(
    private account: Account,
    private origin: string,
    private consortium: string,
  ) {}
  private async request(
    path: string,
    method = "GET",
    body?: unknown,
    key?: string,
  ) {
    const response = await fetch("https://api.mercadopago.com" + path, {
      method,
      headers: {
        Authorization: "Bearer " + this.account.accessToken,
        "Content-Type": "application/json",
        ...(key ? { "X-Idempotency-Key": key } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw Error(
        "Mercado Pago no pudo completar la operación (" +
          response.status +
          ").",
      );
    return response.json();
  }
  private async verifyCollector() {
    const owner = await this.request("/users/me");
    if (
      String(owner.id) !== this.account.collectorId ||
      owner.site_id !== "MLA"
    )
      throw Error(
        "La cuenta de cobro no coincide con el consorcio argentino configurado.",
      );
  }
  async createCheckout(input: {
    intentId: string;
    chargeId: string;
    cents: string;
    expiresAt: string;
  }) {
    await this.verifyCollector();
    const centsValue = BigInt(input.cents);
    if (centsValue < 1n || centsValue > 100000000000n)
      throw Error("Importe fuera del rango de checkout.");
    const data = await this.request(
      "/checkout/preferences",
      "POST",
      {
        items: [
          {
            id: input.chargeId,
            title: "Expensas del consorcio",
            quantity: 1,
            currency_id: "ARS",
            unit_price: Number(centsValue) / 100,
          },
        ],
        external_reference: input.intentId,
        notification_url:
          this.origin + "/api/payments/mercadopago/" + this.consortium,
        back_urls: {
          success: this.origin + "/dashboard/cobranzas",
          pending: this.origin + "/dashboard/cobranzas",
          failure: this.origin + "/dashboard/cobranzas",
        },
        expires: true,
        expiration_date_to: input.expiresAt,
      },
      input.intentId,
    );
    const url =
      this.account.mode === "sandbox"
        ? data.sandbox_init_point
        : data.init_point;
    if (typeof url !== "string" || !url.startsWith("https://"))
      throw Error("Checkout no disponible.");
    return { id: String(data.id), url, expiresAt: input.expiresAt };
  }
  async getPayment(id: string): Promise<VerifiedPayment> {
    if (!/^\d{1,30}$/.test(id)) throw Error("Identificador inválido.");
    const p = await this.request("/v1/payments/" + id);
    if (
      ![
        "pending",
        "in_process",
        "authorized",
        "approved",
        "rejected",
        "cancelled",
        "refunded",
        "charged_back",
        "in_mediation",
      ].includes(p.status)
    )
      throw Error("Estado no reconocido.");
    const status = (
      ["in_process", "authorized", "in_mediation"].includes(p.status)
        ? "pending"
        : p.status
    ) as PaymentStatus;
    return {
      id: String(p.id),
      reference: String(p.external_reference),
      collectorId: String(p.collector_id),
      currency: p.currency_id,
      cents: cents(String(p.transaction_amount)).toString(),
      refundedCents: cents(
        String(p.transaction_amount_refunded ?? 0),
      ).toString(),
      status,
      updatedAt: p.date_last_updated,
      live: p.live_mode === true,
    };
  }
  async createMandate(input: {
    reference: string;
    email: string;
    cents: string;
    reason: string;
  }) {
    if (!this.account.recurring)
      throw Error(
        "Las suscripciones requieren habilitación y pruebas específicas de esta cuenta.",
      );
    await this.verifyCollector();
    const value = BigInt(input.cents);
    if (value <= 0n || value > 100000000000n)
      throw Error("Importe fijo inválido.");
    const p = await this.request(
      "/preapproval",
      "POST",
      {
        reason: input.reason,
        payer_email: input.email,
        external_reference: input.reference,
        back_url: this.origin + "/dashboard/cobranzas",
        status: "pending",
        auto_recurring: {
          frequency: 1,
          frequency_type: "months",
          transaction_amount: Number(value) / 100,
          currency_id: "ARS",
        },
      },
      input.reference,
    );
    return { id: String(p.id), url: p.init_point };
  }
  async cancelMandate(id: string) {
    if (!/^[a-z0-9-]{1,100}$/i.test(id)) throw Error("Mandato inválido.");
    await this.request("/preapproval/" + id, "PUT", { status: "cancelled" });
  }
}
