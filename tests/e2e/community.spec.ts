import { test, expect, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
if (existsSync(".env.pellegrini-demo.local"))
  process.loadEnvFile(".env.pellegrini-demo.local");
async function enter(page: Page) {
  const email = process.env.PELLEGRINI_OWNER_EMAIL,
    password = process.env.PELLEGRINI_OWNER_PASSWORD;
  test.skip(!email || !password, "Requiere cuenta ficticia local");
  await page.goto("/acceso");
  await page.getByRole("button", { name: "Elegir perfil Propietario" }).click();
  await page.getByLabel("Email", { exact: true }).fill(email!);
  await page.getByLabel("Contraseña", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/(?:seleccionar|dashboard)/, { timeout: 20000 });
  if (new URL(page.url()).pathname === "/seleccionar")
    await page.getByRole("button", { name: "Ingresar al consorcio" }).click();
  await expect(page).toHaveURL(/dashboard$/);
}
test("comunidad, actas y adjuntos requieren sesión", async ({ page }) => {
  for (const path of [
    "/dashboard/comunidad",
    "/dashboard/comunidad/acta/00000000-0000-0000-0000-000000000001",
    "/dashboard/comunidad/archivo/00000000-0000-0000-0000-000000000001",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/acceso/);
  }
});
test("worker y confirmaciones externas rechazan peticiones no autenticadas", async ({
  request,
}) => {
  expect((await request.get("/api/community/dispatch")).status()).toBe(401);
  expect([401, 503]).toContain(
    (
      await request.post("/api/community/whatsapp", { data: { entry: [] } })
    ).status(),
  );
});
test("portal móvil consolida comunidad y selección autorizada de calendario", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  const nav = page.getByRole("navigation", {
    name: "Navegación móvil",
    exact: true,
  });
  for (const title of [
    "Inicio",
    "Expensas",
    "Documentos",
    "Comunidad",
    "Perfil",
  ])
    await expect(
      nav.getByRole("link", { name: title, exact: true }),
    ).toBeVisible();
  await nav.getByRole("link", { name: "Comunidad", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Comunidad", exact: true }),
  ).toBeVisible();
  const community = page.getByRole("navigation", {
    name: "Comunidad",
    exact: true,
  });
  await community
    .getByRole("link", { name: "Calendario", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Calendario centralizado" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Cambiar consorcio", exact: true })
    .click();
  await expect(page).toHaveURL(/comunidad\/calendario$/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await community.getByRole("link", { name: "Asambleas", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Asambleas autorizadas", exact: true }),
  ).toBeVisible();
  await community.getByRole("link", { name: "Reservas", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Espacios y reservas", exact: true }),
  ).toBeVisible();
});
