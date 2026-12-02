import { describe, it, expect } from "vitest";
import {
  monthlyCalendar,
  effectiveState,
  portalUrl,
  validCuit,
  validCbu,
} from "../../src/modules/payables/model";
import {
  MockBillPaymentProvider,
  verifiedBillPayment,
  type BillInstruction,
} from "../../src/modules/payables/provider";
const input: BillInstruction = {
  id: "bill",
  consortiumId: "cid",
  amountCents: "10000",
  currency: "ARS",
  serviceCode: "demo",
  idempotencyKey: "key",
};
describe("Proveedores y obligaciones", () => {
  it("calendario mensual considera lunes y año bisiesto", () => {
    const days = monthlyCalendar("2028-02");
    expect(days.filter(Boolean)).toHaveLength(29);
    expect(days.at(-1)).toBe("2028-02-29");
  });
  it("vencido es derivado sin alterar pagos realizados", () => {
    expect(effectiveState("APPROVED", "2026-01-01", "2026-02-01")).toBe(
      "OVERDUE",
    );
    expect(effectiveState("PAID", "2026-01-01", "2026-02-01")).toBe("PAID");
  });
  it("valida CUIT y CBU", () => {
    expect(validCuit("00000000000")).toBe(false);
    expect(validCuit("30999999995")).toBe(true);
    expect(validCuit("30999999999")).toBe(false);
    expect(validCbu("9990000100000000000017")).toBe(true);
    expect(validCbu("9990000100000000000018")).toBe(false);
  });
  it("portal solo acepta HTTPS sin credenciales", () => {
    expect(portalUrl("https://example.invalid")).toBe(
      "https://example.invalid/",
    );
    expect(() => portalUrl("javascript:alert(1)")).toThrow();
    expect(() => portalUrl("https://user:password@example.invalid")).toThrow();
  });
  it.each(["pending", "confirmed", "failed"] as const)(
    "mock %s es explícitamente demostración",
    async (status) => {
      const p = new MockBillPaymentProvider(status);
      const c = await p.execute(input);
      expect(c.status).toBe(status);
      expect(c.live).toBe(false);
      expect(() => verifiedBillPayment(c, input)).toThrow();
      expect(await p.execute(input)).toEqual(c);
      await expect(
        p.execute({ ...input, amountCents: "9999" }),
      ).rejects.toThrow();
    },
  );
  it("no presume que pendiente o fallo sean pagos", () => {
    const c = {
      id: "bill",
      consortiumId: "cid",
      amountCents: "10000",
      currency: "ARS",
      live: true,
      reference: "verified",
      status: "pending" as const,
    };
    expect(verifiedBillPayment(c, input)).toBe(false);
    expect(verifiedBillPayment({ ...c, status: "confirmed" }, input)).toBe(
      true,
    );
    expect(() =>
      verifiedBillPayment({ ...c, consortiumId: "other" }, input),
    ).toThrow();
  });
});
