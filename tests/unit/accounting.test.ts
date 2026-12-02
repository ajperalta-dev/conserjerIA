import { it, expect } from "vitest";
import {
  assertBalanced,
  bankMatches,
} from "../../src/modules/finance/accounting";
it("balancea centavos exactos y rechaza decimales o negativos", () => {
  expect(
    assertBalanced([
      { account_id: "a", debit_cents: "10001", credit_cents: "0" },
      { account_id: "b", debit_cents: "0", credit_cents: "10001" },
    ]),
  ).toBe(10001n);
  expect(() =>
    assertBalanced([
      { account_id: "a", debit_cents: "10001", credit_cents: "0" },
      { account_id: "b", debit_cents: "0", credit_cents: "10000" },
    ]),
  ).toThrow();
  expect(() =>
    assertBalanced([
      { account_id: "a", debit_cents: "1.5", credit_cents: "0" },
      { account_id: "b", debit_cents: "0", credit_cents: "1.5" },
    ]),
  ).toThrow();
});
it("mantiene las coincidencias ambiguas para revisión", () => {
  const row = { id: "a", cents: "100", date: "2026-11-30", reference: "ref" };
  expect(
    bankMatches(row, [
      { ...row, id: "b" },
      { ...row, id: "c" },
    ]),
  ).toHaveLength(2);
  expect(bankMatches({ ...row, reference: "" }, [row])).toHaveLength(0);
});
