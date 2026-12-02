import { describe, it, expect, vi, afterEach } from "vitest";
import { createHmac } from "node:crypto";
import {
  validSignature,
  configuredAccount,
  MercadoPagoProvider,
} from "../../src/modules/payments/mercadopago";
import { netPayment } from "../../src/modules/payments/reconcile";
import {
  MockPaymentProvider,
  type VerifiedPayment,
} from "../../src/modules/payments/provider";
const expected = {
  id: "intent",
  collectorId: "123",
  cents: "1000",
  live: true,
};
const payment: VerifiedPayment = {
  id: "42",
  reference: "intent",
  collectorId: "123",
  currency: "ARS",
  cents: "1000",
  refundedCents: "0",
  live: true,
  status: "approved",
  updatedAt: "2026-12-01T12:00:00Z",
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Cobranza verificada", () => {
  it("aprobado, parcial y devolución conservan centavos", () => {
    expect(netPayment(payment, expected)).toBe(1000n);
    expect(netPayment({ ...payment, refundedCents: "275" }, expected)).toBe(
      725n,
    );
    expect(
      netPayment(
        { ...payment, status: "refunded", refundedCents: "1000" },
        expected,
      ),
    ).toBe(0n);
  });
  it.each(["pending", "rejected", "cancelled", "charged_back"] as const)(
    "%s no acredita",
    (status) => expect(netPayment({ ...payment, status }, expected)).toBe(0n),
  );
  it.each([
    { reference: "other" },
    { collectorId: "other" },
    { cents: "999" },
    { currency: "USD" },
    { live: false },
    { refundedCents: "1001" },
    { updatedAt: "invalid" },
  ])("rechaza un pago incompatible %j", (change) =>
    expect(() => netPayment({ ...payment, ...change }, expected)).toThrow(),
  );
  it("valida firma HMAC y rechaza adulteración o replay vencido", () => {
    const ts = "1796032800",
      now = Number(ts) * 1000;
    const sig = createHmac("sha256", "secret")
      .update("id:abc;request-id:req;ts:" + ts + ";")
      .digest("hex");
    expect(
      validSignature("ABC", "req", "ts=" + ts + ",v1=" + sig, "secret", now),
    ).toBe(true);
    expect(
      validSignature("other", "req", "ts=" + ts + ",v1=" + sig, "secret", now),
    ).toBe(false);
    expect(
      validSignature(
        "abc",
        "req",
        "ts=" + ts + ",v1=" + sig,
        "secret",
        now + 300001,
      ),
    ).toBe(false);
    expect(
      validSignature("abc", "req", "ts=" + ts + ",v1=aa", "secret", now),
    ).toBe(false);
  });
  it("producción está deshabilitada por defecto", () => {
    vi.stubEnv(
      "MP_ACCOUNTS_JSON",
      JSON.stringify({
        demo: {
          accessToken: "test",
          webhookSecret: "test",
          collectorId: "123",
          mode: "live",
        },
      }),
    );
    vi.stubEnv("PAYMENTS_LIVE_ENABLED", "false");
    expect(configuredAccount("demo")).toBeNull();
  });
  it("el mock no acredita obligaciones", async () => {
    const mock = new MockPaymentProvider();
    expect(mock.supports.variableRecurring).toBe(false);
    await expect(mock.getPayment()).rejects.toThrow();
  });
  it("Checkout verifica primero la cuenta argentina del consorcio", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ id: "wrong", site_id: "MLA" }));
    vi.stubGlobal("fetch", fetcher);
    const provider = new MercadoPagoProvider(
      {
        accessToken: "test",
        webhookSecret: "test",
        collectorId: "123",
        mode: "sandbox",
      },
      "https://example.invalid",
      "cid",
    );
    await expect(
      provider.createCheckout({
        intentId: "i",
        chargeId: "c",
        cents: "1000",
        expiresAt: "2026-12-01",
      }),
    ).rejects.toThrow("cuenta");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
