/**
 * Recorrido 5: quien llega sin sesion.
 *
 * Por primera vez, `/` lleva a la bienvenida, que explica el proyecto. Quien ya
 * entro alguna vez desde ese navegador va directo a entrar: a un operador cuya
 * sesion vencio no hay que volver a presentarle el sistema cada mañana.
 */
import { expect, test } from "@playwright/test";

import { entrarComoPrueba } from "./ayudas";

test("quien llega por primera vez ve la bienvenida, completa y sin esperar al scroll", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/bienvenida$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Los problemas de la calle/ }),
  ).toBeVisible();

  // El ejemplo termina en la regla de verdad: el tercero queda aparte, dudoso,
  // y el contador del caso no lo suma.
  await expect(page.getByText(/Queda aparte, marcado como dudoso/)).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.getByText("2 reportes", { exact: true })).toBeVisible();

  // Las capturas cargan de verdad: una ruta mal escrita deja un marco vacio y
  // no da ningun error. Cuatro del escritorio, tres del telefono y las dos fotos
  // de la conversacion con el bot.
  const capturas = page.locator('img[src^="/bienvenida/"]');
  await expect(capturas).toHaveCount(9);
  for (const img of await capturas.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth))
      .toBeGreaterThan(0);
  }

  // Lo no medido dice «pendiente», no un numero.
  await expect(page.getByText("Sin muestra")).toHaveCount(2);

  await page.getByRole("link", { name: /Probar la demo/ }).first().click();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByLabel("Usuario de prueba")).toBeVisible();
});

test("quien ya entro desde este navegador va directo a entrar", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("smart-report:ya-entro", "1"));
  await page.goto("/");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("entrar al tablero deja recordado este navegador", async ({ page }) => {
  await entrarComoPrueba(page);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("smart-report:ya-entro")))
    .toBe("1");
});
