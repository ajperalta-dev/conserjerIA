import { describe, it, expect } from "vitest";
import {
  modules,
  activeModule, modulePath,
  searchModules,
} from "../../src/modules/navigation/catalog";
import { listConsorcios } from "../../src/modules/consorcios/domain";
import { formatMoney } from "../../src/lib/region";
describe("Base de la plataforma", () => {
  it("identifica el módulo más específico en fichas y subrutas", () => {
    for (const [id] of modules)
      expect(activeModule(modulePath(id, "/dashboard"), "/dashboard")?.[0]).toBe(id);
    expect(activeModule("/dashboard/servicios-y-pagos/proveedores/123", "/dashboard")?.[0]).toBe("proveedores");
    expect(activeModule("/dashboard/propiedades/unidades/123", "/dashboard")?.[0]).toBe("unidades");
    expect(activeModule("/dashboard/libro-falso", "/dashboard")).toBeUndefined();
  });
  it("publica 17 rutas únicas", () =>
    expect(new Set(modules.map(([id]) => modulePath(id))).size).toBe(17));
  it("encuentra módulos sin tildes", () =>
    expect(searchModules(" DOCUMENTACION ")[0][0]).toBe("documentacion"));
  it("formatea pesos con decimales argentinos", () =>
    expect(formatMoney(1234.5)).toContain("1.234,50"));
  it("rechaza un contexto incompleto", async () => {
    await expect(
      listConsorcios({ userId: "", tenantId: "a" }, { list: async () => [] }),
    ).rejects.toThrow("membresía");
  });
  it("rechaza resultados de otro tenant", async () => {
    await expect(
      listConsorcios(
        { userId: "u", tenantId: "a" },
        { list: async () => [{ id: "1", nombre: "", tenantId: "b" }] },
      ),
    ).rejects.toThrow("tenant");
  });
});
