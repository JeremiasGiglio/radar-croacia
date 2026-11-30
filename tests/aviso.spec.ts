// ZL-199: el aviso de la charla del IV Encuentro se ve solo el 30/11/2026 hasta las 19:15 de Argentina.
import { test, expect, type Page } from "@playwright/test";

async function abrir(page: Page, cuando: string) {
  await page.route(/cloudflareinsights\.com/, (r) =>
    r.fulfill({ status: 200, contentType: "text/javascript", body: "" }),
  );
  await page.clock.setFixedTime(new Date(cuando));
  await page.goto("/");
  await expect(page.locator('#list[data-render="js"] article').first()).toBeVisible();
}
const aviso = (page: Page) => page.locator("#aviso-imin");

test("el 30/11 aparece con la inscripción, el programa y los horarios", async ({ page }) => {
  await abrir(page, "2026-11-30T11:00:00-03:00");
  await expect(aviso(page)).toBeVisible();
  await expect(aviso(page).getByRole("heading")).toContainText("IV Encuentro");
  await expect(aviso(page)).toContainText("17:45");
  await expect(aviso(page)).toContainText("15:45");
  await expect(aviso(page).getByRole("link", { name: /Inscribirme/ })).toHaveAttribute(
    "href",
    "https://us06web.zoom.us/meeting/register/Z-3GTQsYT5qLlXRJqdr7qA",
  );
  for (const a of await aviso(page).getByRole("link").all()) {
    expect(await a.getAttribute("href")).toMatch(/^https:\/\//);
    expect(await a.getAttribute("rel")).toContain("noopener");
  }
  // Nada más ancho que la pantalla con el aviso abierto.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("se cierra con Escape y no vuelve a salir en la misma pestaña", async ({ page }) => {
  await abrir(page, "2026-11-30T11:00:00-03:00");
  await expect(aviso(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(aviso(page)).toBeHidden();
  await page.reload();
  await expect(page.locator('#list[data-render="js"] article').first()).toBeVisible();
  await expect(aviso(page)).toBeHidden();
});

test("se cierra con la X y deja usar la página", async ({ page }) => {
  await abrir(page, "2026-11-30T18:00:00-03:00");
  await page.getByRole("button", { name: "Cerrar el aviso" }).click();
  await expect(aviso(page)).toBeHidden();
  await expect(page.locator("#chat-open")).toBeVisible();
});

for (const [cuando, nombre] of [
  ["2026-11-29T23:59:00-03:00", "el día anterior"],
  ["2026-11-30T19:15:00-03:00", "cuando termina el panel"],
  ["2026-12-01T10:00:00-03:00", "el día siguiente"],
]) {
  test(`no aparece ${nombre}`, async ({ page }) => {
    await abrir(page, cuando);
    await expect(aviso(page)).toBeHidden();
  });
}
