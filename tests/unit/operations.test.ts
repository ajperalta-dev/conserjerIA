import { it, expect } from "vitest";
import qr from "qrcode-generator";
import {
  recurrenceDate,
  transitions,
} from "../../src/modules/operations/model";
it("próxima ejecución conserva frecuencia y evita acumular vencimientos pasados", () => {
  expect(recurrenceDate("2026-12-01", "2026-12-03", 30)).toBe("2027-01-02");
  expect(recurrenceDate("2026-12-10", "2026-12-03", 30)).toBe("2027-01-09");
  expect(() => recurrenceDate("2026-12-01", "2026-12-03", 0)).toThrow();
});
it("no permite cerrar un reporte sin resolución", () => {
  expect(transitions.OPEN).not.toContain("CLOSED");
  expect(transitions.CLOSED).toEqual([]);
  expect(transitions.RESOLVED).toContain("CLOSED");
});
it("QR se genera localmente para una URL protegida y sin contenido remoto", () => {
  const code = qr(0, "M");
  code.addData("https://example.invalid/dashboard/mantenimiento/activo/demo");
  code.make();
  const svg = code.createSvgTag();
  expect(svg).toContain("<svg");
  expect(svg).not.toContain("<script");
  expect(svg).not.toContain("<image");
});
