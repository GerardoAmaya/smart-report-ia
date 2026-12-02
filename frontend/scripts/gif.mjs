/**
 * El GIF del README: un recorrido de verdad por el sistema desplegado.
 *
 * Es un guion por lo mismo que las capturas: un GIF hecho a mano envejece con
 * el primer cambio de diseño y nadie lo rehace. Este se rehace con un comando.
 *
 * Graba con Playwright —la bienvenida con su ejemplo, entrar como invitado, el
 * resumen, un caso y el mapa en 3D— y lo pasa a GIF con ffmpeg. Corre en el
 * host, como capturas.mjs, y contra produccion por el mismo tunel:
 *
 *   ssh -f -N -L 8443:127.0.0.1:443 ubuntu@SERVIDOR
 *   BASE_URL=https://DOMINIO:8443 RESOLVER="MAP DOMINIO 127.0.0.1" \
 *     DEMO_PASSWORD=... node scripts/gif.mjs
 *
 * El invitado de produccion solo mira, asi que el recorrido no cambia nada.
 * Playwright no graba el puntero: se dibuja uno, para que los clics se vean
 * venir en vez de que la pantalla salte sola.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const PASSWORD = process.env.DEMO_PASSWORD;
const DESTINO = process.env.DESTINO ?? "../docs/capturas";
const RESOLVER = process.env.RESOLVER;
const ANCHO = 1280;
const ALTO = 800;

if (!PASSWORD) {
  console.error("Falta DEMO_PASSWORD: es la contraseña del usuario de prueba.");
  process.exit(1);
}

// Un puntero dibujado que sigue al raton de Playwright y se encoge al hacer clic.
const PUNTERO = `
  addEventListener("DOMContentLoaded", () => {
    const p = document.createElement("div");
    p.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;" +
      "margin:-11px 0 0 -11px;border-radius:50%;background:rgba(31,111,92,.35);" +
      "border:2px solid rgba(31,111,92,.9);transition:transform .12s;left:-50px;top:-50px";
    document.body.appendChild(p);
    addEventListener("mousemove", (e) => { p.style.left = e.clientX + "px"; p.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", () => { p.style.transform = "scale(.7)"; }, true);
    addEventListener("mouseup", () => { p.style.transform = ""; }, true);
  });
`;

const carpeta = await mkdtemp(join(tmpdir(), "smart-report-gif-"));
const navegador = await chromium.launch({
  args: RESOLVER ? [`--host-resolver-rules=${RESOLVER}`] : [],
});

let inicio = 0;
try {
  const contexto = await navegador.newContext({
    viewport: { width: ANCHO, height: ALTO },
    recordVideo: { dir: carpeta, size: { width: ANCHO, height: ALTO } },
  });
  await contexto.addInitScript(PUNTERO);
  const t0 = Date.now();
  const pagina = await contexto.newPage();

  // Lleva el puntero hasta el elemento, despacio, y hace clic.
  async function clic(localizador) {
    const caja = await localizador.boundingBox();
    await pagina.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2, { steps: 18 });
    await pagina.waitForTimeout(250);
    await localizador.click();
  }

  // 1. La bienvenida: el ejemplo de tres reportes y un caso, entero.
  await pagina.goto(`${BASE}/bienvenida`);
  await pagina.getByRole("heading", { level: 1 }).waitFor();
  // El GIF empieza aqui: lo anterior es la pantalla en blanco de la carga.
  inicio = (Date.now() - t0) / 1000;
  await pagina.mouse.move(ANCHO * 0.3, ALTO * 0.75);
  await pagina.getByText(/Queda aparte, marcado como dudoso/).waitFor({ timeout: 15000 });
  await pagina.waitForTimeout(900);

  // 2. Entrar como invitado.
  await clic(pagina.getByRole("link", { name: /Probar la demo/ }).first());
  await pagina.locator("#password").waitFor();
  await pagina.waitForTimeout(400);
  await clic(pagina.locator("#password"));
  await pagina.locator("#password").pressSequentially(PASSWORD, { delay: 35 });
  await clic(pagina.locator('button[type="submit"]'));

  // 3. El resumen.
  await pagina.getByRole("tab", { name: "Resumen", exact: true }).waitFor({ timeout: 20000 });
  // Hasta que el resumen tenga datos, no los esqueletos de carga.
  await pagina.getByText("Lo que el sistema junta").waitFor({ timeout: 20000 });
  await pagina.waitForTimeout(2200);

  // 4. El primer caso de la cola, el mas grave.
  await clic(pagina.getByRole("button", { name: /Calle o acera|Agua|Alumbrado|Basura/ }).first());
  await pagina.waitForTimeout(2500);

  // 5. El mapa, y en 3D.
  await clic(pagina.getByRole("tab", { name: "Mapa", exact: true }));
  await pagina.waitForTimeout(2000);
  await clic(pagina.getByRole("button", { name: /^3d$/i }));
  await pagina.mouse.move(ANCHO - 40, ALTO / 2, { steps: 10 });
  await pagina.waitForTimeout(3000);

  await contexto.close();
} finally {
  await navegador.close();
}

const [video] = (await readdir(carpeta)).filter((f) => f.endsWith(".webm"));
const salida = `${DESTINO}/recorrido.gif`;
// Paleta propia, 7 cuadros por segundo y 800 px: con la paleta generica los
// verdes del tablero salian con bandas, y a 10 cuadros y 960 px pesaba 11 MB,
// demasiado para un README que se abre en el celular. Lo que mas pesa es el
// mapa 3D girando: por eso dura poco.
execFileSync("ffmpeg", [
  "-y",
  "-loglevel", "error",
  "-ss", inicio.toFixed(2),
  "-i", join(carpeta, video),
  "-vf",
  "fps=7,scale=800:-1:flags=lanczos,split[a][b];" +
    "[a]palettegen=max_colors=96:stats_mode=diff[p];" +
    "[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle",
  salida,
]);
await rm(carpeta, { recursive: true, force: true });
console.log(`  ${salida}`);
