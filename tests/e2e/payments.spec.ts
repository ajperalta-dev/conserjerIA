import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
if (existsSync(".env.pellegrini-demo.local"))
  process.loadEnvFile(".env.pellegrini-demo.local");
test("cobranzas y recibos requieren sesión", async ({ page }) => {
  await page.goto("/dashboard/cobranzas");
  await expect(page).toHaveURL(/acceso/);
  await page.goto(
    "/dashboard/cobranzas/recibo/00000000-0000-0000-0000-000000000001",
  );
  await expect(page).toHaveURL(/acceso/);
});
test("una notificación inventada no confirma un pago", async ({ request }) => {
  const response = await request.post(
    "/api/payments/mercadopago/9bca0802-8020-4000-8000-000000000002?data.id=1",
    { data: { status: "approved" } },
  );
  expect([401, 503]).toContain(response.status());
});
test("portal móvil distingue la demostración de la cobranza real", async ({
  page,
}) => {
  const email = process.env.PELLEGRINI_OWNER_EMAIL,
    password = process.env.PELLEGRINI_OWNER_PASSWORD;
  test.skip(!email || !password, "Requiere la cuenta ficticia local.");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/acceso");
  await page.getByRole("button", { name: "Elegir perfil Propietario" }).click();
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Contraseña").fill(password!);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/(?:seleccionar|dashboard)/);
  if (new URL(page.url()).pathname === "/seleccionar")
    await page.getByRole("button", { name: "Ingresar al consorcio" }).click();
  await page.goto("/dashboard/cobranzas");
  await expect(
    page.getByRole("heading", { name: "Mis pagos", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("No se programan débitos.", { exact: false }),
  ).toBeVisible();
  await page.getByLabel("Escenario").selectOption("approved");
  await expect(
    page.getByRole("status").filter({ hasText: "Demostración: approved" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
