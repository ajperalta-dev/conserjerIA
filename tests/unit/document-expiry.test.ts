import { expect, it } from "vitest";
import { documentExpiryStart } from "../../src/modules/book/expiry";

it("incluye desde el primer día del mes histórico aunque cambie el año", () => {
  expect(documentExpiryStart("2026-12", "2027-01-15")).toBe("2026-12-01");
});
it("incluye los documentos que vencen hoy en el mes actual", () => {
  expect(documentExpiryStart("2027-01", "2027-01-15")).toBe("2027-01-15");
});
