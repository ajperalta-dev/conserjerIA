import { test, expect } from "@playwright/test";
test("landing, búsqueda, módulo de muestra y tema persistente", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Recorrer la demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Inicio", exact: true }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    /light|dark/,
  );
  await page.keyboard.press("Control+k");
  await page
    .getByRole("textbox", { name: "Nombre del módulo" })
    .fill("documentacion");
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Documentación" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Libro Digital" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cambiar tema" }).click();
  const theme = await page.locator("html").getAttribute("data-theme");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme!);
});
test("navegación móvil y acceso privado cerrado", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/acceso$/);
  await page.getByRole("link", { name: "Explorar demo" }).click();
  await page.getByRole("button", { name: "Módulos", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Asambleas" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Asambleas", exact: true }),
  ).toBeVisible();
});

test("rechaza un enlace de sesión inválido y elimina sus tokens de la URL", async ({
  page,
}) => {
  await page.goto("/auth/callback#access_token=invalid&refresh_token=invalid");
  await expect(page).toHaveURL(/auth\/complete$/);
  await expect(page.getByRole("status")).toContainText("No se pudo verificar");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/acceso$/);
});
