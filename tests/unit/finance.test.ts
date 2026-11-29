import { describe, it, expect } from "vitest";
import {
  allocate,
  balance,
  cents,
  coefficientAllocation,
  periodAmount,
  pilotGroups,
  pilotItems,
  transitions,
} from "../../src/modules/finance/engine";
describe("Motor de expensas", () => {
  it("reproduce exactamente los seis grupos de Pellegrini y el total", () => {
    const total = pilotItems.reduce(
      (sum, [, amount]) => sum + cents(amount),
      0n,
    );
    expect(total).toBe(61320600n);
    const rows = coefficientAllocation(
      total,
      pilotGroups.map(([id, percent]) => ({ id, percent })),
    );
    expect(rows.map((row) => row.cents)).toEqual([
      7444321n,
      13809399n,
      6506116n,
      8658469n,
      12405157n,
      12497138n,
    ]);
    expect(rows.reduce((sum, r) => sum + r.cents, 0n)).toBe(total);
  });
  it("rechaza coeficientes inválidos y conjuntos incompletos", () => {
    for (const percent of ["-1", "101", "NaN", "1.0000001", "99.99"])
      expect(() =>
        coefficientAllocation(100n, [{ id: "a", percent }]),
      ).toThrow();
  });
  it("distribuye centavos y créditos de modo determinista", () => {
    const w = [
      { id: "b", weight: 1n },
      { id: "a", weight: 1n },
      { id: "c", weight: 1n },
    ];
    expect(allocate(2n, w).map((r) => r.cents)).toEqual([1n, 1n, 0n]);
    expect(allocate(-2n, w).map((r) => r.cents)).toEqual([-1n, -1n, 0n]);
  });
  it("conserva el gasto individual y los pagos parciales sin duplicar responsables", () => {
    expect(
      allocate(cents("100"), [{ id: "unidad", weight: 1n }])[0].cents,
    ).toBe(10000n);
    expect(
      balance([
        { kind: "DEBIT", cents: 10000n },
        { kind: "PAYMENT", cents: 3000n },
      ]),
    ).toBe(7000n);
    expect(
      balance([
        { kind: "DEBIT", cents: 10000n },
        { kind: "PAYMENT", cents: 12000n },
      ]),
    ).toBe(-2000n);
  });
  it("distingue importe mensual y total trimestral y conserva cuotas", () => {
    expect(() => periodAmount(61320600n, "UNCONFIRMED", 3, 0)).toThrow();
    expect(periodAmount(61320600n, "MONTHLY", 3, 1)).toBe(61320600n);
    expect(
      [0, 1, 2].reduce(
        (sum, i) => sum + periodAmount(100n, "PERIOD_TOTAL", 3, i),
        0n,
      ),
    ).toBe(100n);
    expect(transitions.PUBLISHED).toEqual(["CLOSED"]);
  });
});
