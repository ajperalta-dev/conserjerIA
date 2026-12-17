import { expect, test } from "@playwright/test";

test("landing SaaS publica límites honestos y borradores legales marcados", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /expensas claras/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Starter" })).toBeVisible();
  await page.getByRole("link", { name: "Privacidad" }).click();
  await expect(page.getByRole("status")).toContainText("Borrador interno — no vigente");
});

test("manifest PWA disponible y sin estrategia de caché privada", async ({ page, request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBeTruthy();
  const manifest = await response.json();
  expect(manifest.name).toBe("ConserjerIA");
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.some((icon: { purpose?: string }) => icon.purpose?.includes("maskable"))).toBe(true);
  await page.goto("/");
  await page.context().setOffline(true);
  await expect(page.getByRole("status")).toContainText("No se guardan datos ni se confirman operaciones financieras");
});
