/**
 * El video del recorrido, en MP4, para enseñar el proyecto fuera del README.
 *
 * Mas largo y mas nitido que el GIF (gif.mjs): baja por la bienvenida, entra
 * como invitado, pasa por el resumen, un caso y el mapa 3D, y le hace una
 * pregunta **real** al asistente (unos USD 0,006).
 *
 * No usa la grabacion de video de Playwright: comprime tanto que el texto sale
 * borroso. Pide los cuadros al navegador (`Page.startScreencast`) como JPEG a
 * 1920 px, y ffmpeg los monta. El navegador solo manda un cuadro cuando algo
 * cambia en pantalla, asi que cada uno lleva su hora y dura hasta el siguiente.
 *
 *   ssh -f -N -L 8443:127.0.0.1:443 ubuntu@SERVIDOR
 *   BASE_URL=https://DOMINIO:8443 RESOLVER="MAP DOMINIO 127.0.0.1" \
 *     DEMO_PASSWORD=... node scripts/video.mjs
 *
 * El invitado de produccion solo mira, asi que el recorrido no cambia nada.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const PASSWORD = process.env.DEMO_PASSWORD;
const DESTINO = process.env.DESTINO ?? "../docs/capturas";
const RESOLVER = process.env.RESOLVER;
const ANCHO = 1440;
const ALTO = 900;
const PREGUNTA = "¿Qué quedó pendiente? Dame los urgentes primero.";

if (!PASSWORD) {
  console.error("Falta DEMO_PASSWORD: es la contraseña del usuario de prueba.");
  process.exit(1);
}

// Un puntero dibujado: el navegador no pinta el suyo en los cuadros.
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

const carpeta = await mkdtemp(join(tmpdir(), "smart-report-video-"));
const navegador = await chromium.launch({
  args: RESOLVER ? [`--host-resolver-rules=${RESOLVER}`] : [],
});

/** Cada cuadro: su archivo y cuando llego, en segundos. */
const cuadros = [];
let grabando = false;
const pendientes = [];

try {
  const contexto = await navegador.newContext({
    viewport: { width: ANCHO, height: ALTO },
    deviceScaleFactor: 2,
  });
  await contexto.addInitScript(PUNTERO);
  const pagina = await contexto.newPage();
  const cdp = await contexto.newCDPSession(pagina);

  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    if (!grabando) return;
    const archivo = join(carpeta, `${String(cuadros.length).padStart(6, "0")}.jpg`);
    cuadros.push({ archivo, t: metadata.timestamp });
    pendientes.push(writeFile(archivo, Buffer.from(data, "base64")));
  });

  async function clic(localizador) {
    const caja = await localizador.boundingBox();
    await pagina.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2, { steps: 22 });
    await pagina.waitForTimeout(250);
    await localizador.click();
  }

  // Baja o sube la pagina poco a poco, como alguien leyendo.
  async function desplazar(total, pasos = 40) {
    for (let i = 0; i < pasos; i++) {
      await pagina.mouse.wheel(0, total / pasos);
      await pagina.waitForTimeout(28);
    }
  }

  // 1. La bienvenida. Se graba desde que el titular ya esta en pantalla.
  await pagina.goto(`${BASE}/bienvenida`);
  await pagina.getByRole("heading", { level: 1 }).waitFor();
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: 92,
    maxWidth: 1920,
    maxHeight: 1200,
    everyNthFrame: 1,
  });
  grabando = true;
  await pagina.mouse.move(ANCHO * 0.3, ALTO * 0.78);
  await pagina.getByText(/Queda aparte, marcado como dudoso/).waitFor({ timeout: 15000 });
  await pagina.waitForTimeout(1800);

  // Como funciona, y la conversacion con el bot.
  await desplazar(820);
  await pagina.waitForTimeout(1800);
  await pagina.locator("#conversacion-bot").scrollIntoViewIfNeeded();
  await desplazar(520);
  await pagina.waitForTimeout(3200);
  await desplazar(-5000, 45);
  await pagina.waitForTimeout(700);

  // 2. Entrar como invitado.
  await clic(pagina.getByRole("link", { name: /Probar la demo/ }).first());
  await pagina.locator("#password").waitFor();
  await pagina.waitForTimeout(1200);
  await clic(pagina.locator("#password"));
  await pagina.locator("#password").pressSequentially(PASSWORD, { delay: 40 });
  await clic(pagina.locator('button[type="submit"]'));

  // 3. El resumen.
  await pagina.getByRole("tab", { name: "Resumen", exact: true }).waitFor({ timeout: 20000 });
  await pagina.getByText("Lo que el sistema junta").waitFor({ timeout: 20000 });
  await pagina.waitForTimeout(3200);

  // 4. El primer caso de la cola, el mas grave.
  await clic(pagina.getByRole("button", { name: /Calle o acera|Agua|Alumbrado|Basura/ }).first());
  await pagina.waitForTimeout(3500);

  // 5. El mapa, y en 3D.
  await clic(pagina.getByRole("tab", { name: "Mapa", exact: true }));
  await pagina.waitForTimeout(3000);
  await clic(pagina.getByRole("button", { name: /^3d$/i }));
  await pagina.mouse.move(ANCHO * 0.55, ALTO * 0.9, { steps: 12 });
  await pagina.waitForTimeout(6500);

  // 6. Una pregunta de verdad al asistente.
  await clic(pagina.getByRole("button", { name: "Asistente", exact: true }));
  const caja = pagina.getByPlaceholder("Pregunta sobre los casos…");
  await caja.waitFor();
  await pagina.waitForTimeout(900);
  await clic(caja);
  await caja.pressSequentially(PREGUNTA, { delay: 32 });
  await pagina.waitForTimeout(400);
  const respuesta = pagina.waitForResponse((r) => r.url().includes("/board/asistente"), {
    timeout: 60000,
  });
  await pagina.keyboard.press("Enter");
  await respuesta;
  await pagina.waitForTimeout(5500);

  grabando = false;
  await cdp.send("Page.stopScreencast");
  await Promise.all(pendientes);
  await contexto.close();
} finally {
  await navegador.close();
}

// La lista para ffmpeg: cada cuadro dura hasta que llega el siguiente. El
// ultimo se repite al final porque el formato ignora la duracion del ultimo.
const lineas = cuadros.flatMap((c, i) => {
  const sigue = cuadros[i + 1];
  const dura = sigue ? Math.max(sigue.t - c.t, 0.001) : 1.5;
  return [`file '${c.archivo}'`, `duration ${dura.toFixed(4)}`];
});
lineas.push(`file '${cuadros.at(-1).archivo}'`);
const lista = join(carpeta, "cuadros.txt");
await writeFile(lista, lineas.join("\n"));

const salida = `${DESTINO}/recorrido.mp4`;
execFileSync("ffmpeg", [
  "-y",
  "-loglevel", "error",
  "-f", "concat",
  "-safe", "0",
  "-i", lista,
  // 30 cuadros fijos y dimensiones pares: lo que piden los reproductores y
  // las plataformas donde se sube. `faststart` deja ver el video sin bajarlo
  // entero.
  "-vf", "fps=30,scale=1920:-2:flags=lanczos",
  "-c:v", "libx264",
  "-preset", "slow",
  "-crf", "20",
  "-pix_fmt", "yuv420p",
  "-movflags", "+faststart",
  salida,
]);
await rm(carpeta, { recursive: true, force: true });
console.log(`  ${salida} (${cuadros.length} cuadros)`);
