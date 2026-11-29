import { describe, it, expect } from "vitest";
import { rotatePoint } from "../../src/modules/book/model";
import { validateBookFile } from "../../src/modules/book/validate-file";
describe("Libro Digital", () => {
  it("conserva la posición normalizada al rotar y deshacer la rotación", () => {
    const p = rotatePoint(0.13, 0.82, 90);
    const restored = rotatePoint(p.x, p.y, 270);
    expect(restored.x).toBeCloseTo(0.13);
    expect(restored.y).toBeCloseTo(0.82);
  });
  it("rechaza una extensión que no coincide con la firma del archivo", async () => {
    await expect(
      validateBookFile(new File(["texto"], "plano.pdf")),
    ).rejects.toThrow("contenido");
    await expect(
      validateBookFile(new File(["%PDF-1.7"], "plano.pdf")),
    ).resolves.toMatchObject({ mime: "application/pdf" });
  });
});
