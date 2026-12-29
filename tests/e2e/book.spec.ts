import { existsSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
if (existsSync(".env.pellegrini-demo.local"))
  process.loadEnvFile(".env.pellegrini-demo.local");
async function login(page: Page, role: "ADMIN" | "OWNER" | "TENANT") {
  const email = process.env["PELLEGRINI_" + role + "_EMAIL"],
    password = process.env["PELLEGRINI_" + role + "_PASSWORD"];
  test.skip(!email || !password, "Requiere cuentas ficticias.");
  await page.goto("/acceso");
  await page.getByRole("button", { name: "Elegir perfil " + ({ ADMIN: "Administrador", OWNER: "Propietario", TENANT: "Inquilino" }[role]) }).click();
  await page.getByLabel("Email", { exact: true }).fill(email!);
  await page.getByLabel("Contraseña", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/(?:seleccionar|dashboard)/);
  if (new URL(page.url()).pathname === "/seleccionar")
    await page.getByRole("button", { name: "Ingresar al consorcio" }).click();
  await expect(page).toHaveURL(/dashboard$/);
}
test("dashboard real y expediente piloto sin archivos inventados", async ({
  page,
}) => {
  await login(page, "ADMIN");
  await expect(
    page.getByRole("heading", { name: "Resumen del mes" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Expensas cobradas" })).toBeVisible();
  const occupancy = page.getByRole("heading", { name: "Tasa de ocupación" });
  await expect(occupancy).toBeHidden();
  await page.getByText("Consorcios, unidades y ocupación", { exact: true }).click();
  await expect(occupancy).toBeVisible();
  await page.goto("/dashboard/libro");
  await expect(
    page.getByRole("heading", { name: "Libro Digital del Edificio" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Plano original de mensura", exact: true })
    .click();
  await expect(
    page.getByText("El archivo original todavía no se cargó."),
  ).toBeVisible();
  await page
    .getByText("Cargar archivo o nueva versión", { exact: true })
    .click();
  await expect(
    page.getByLabel("Arrastrá un archivo o elegilo desde tu dispositivo"),
  ).toBeVisible();
  await page.getByText("Permisos por documento", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Otorgar acceso" }),
  ).toBeVisible();
});
for (const role of ["OWNER", "TENANT"] as const)
  test(
    role + " usa el portal en móvil y no ve el expediente privado",
    async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await login(page, role);
      await expect(
        page.getByRole("heading", { name: "Mi edificio" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Pagar ahora" }),
      ).toBeDisabled();
      const own =
        role === "OWNER" ? "Planta baja 0-1 con cochera 06" : "Planta baja 0-2";
      await expect(page.getByRole("link", { name: own })).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.getByRole("link", { name: "Abrir Libro Digital" }).click();
      await expect(
        page.getByRole("heading", { name: "Libro Digital del Edificio" }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", {
          name: "Plano original de mensura",
          exact: true,
        }),
      ).toHaveCount(0);
      await expect(
        page.getByText("Nuevo documento", { exact: true }),
      ).toHaveCount(0);
    },
  );

test("visor PDF renderiza páginas, rotación y ficha de marcador", async ({
  page,
}) => {
  test.skip(
    process.env.BOOK_VIEWER_FIXTURE !== "1",
    "Requiere fixture temporal privado del visor.",
  );
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << >> /Contents 4 0 R >>",
    "<< /Length 0 >>\nstream\n\nendstream",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << >> /Contents 6 0 R >>",
    "<< /Length 0 >>\nstream\n\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += index + 1 + " 0 obj\n" + object + "\nendobj\n";
  });
  const xref = Buffer.byteLength(pdf);
  pdf +=
    "xref\n0 7\n0000000000 65535 f \n" +
    offsets
      .slice(1)
      .map((offset) => String(offset).padStart(10, "0") + " 00000 n \n")
      .join("") +
    "trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n" +
    xref +
    "\n%%EOF";
  await login(page, "ADMIN");
  await page.route(
    "**/dashboard/libro/archivo/7e570000-0000-4000-8000-000000000002",
    (route) =>
      route.fulfill({ contentType: "application/pdf", body: Buffer.from(pdf) }),
  );
  await page.goto("/dashboard/libro/7e570000-0000-4000-8000-000000000001");
  await expect(
    page.getByRole("combobox", { name: "Página", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "Página 1" })).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveAttribute("width", /[1-9]\d+/);
  await page
    .getByRole("button", { name: "Marcador de prueba técnica", exact: true })
    .click();
  await expect(
    page.getByRole("link", {
      name: "Ver ficha de Planta baja 0-1 con cochera 06",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Rotar", exact: true }).click();
  await page.getByRole("button", { name: "Acercar", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "No se pudo" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Página", exact: true }),
  ).toHaveValue("2");
  await expect(
    page.getByRole("button", {
      name: "Marcador de prueba técnica",
      exact: true,
    }),
  ).toHaveCount(0);
});
