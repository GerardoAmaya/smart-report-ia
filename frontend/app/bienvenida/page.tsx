/**
 * La presentacion del proyecto, para quien llega sin sesion.
 *
 * `/entrar` es una puerta que quien despacha cruza a diario y por eso dice lo
 * minimo. Esta es para quien llega desde el portafolio o desde GitHub y no
 * sabe que hay detras: que es, como funciona, como se ve y que esta medido.
 *
 * Tres reglas, las mismas del resto:
 * - **Sin datos en vivo.** Lo que se publica sin sesion lo puede pedir
 *   cualquiera. Las cifras de abajo son mediciones fechadas, escritas aqui.
 * - **Lo que no esta medido dice «pendiente».** Un numero inventado en la
 *   portada seria justo lo que este proyecto evita.
 * - **El contenido no espera al scroll.** Todo se ve sin JavaScript: una
 *   seccion que aparece al desplazarse sale vacia en una captura o en la vista
 *   previa de un enlace. Lo unico que se mueve es el ejemplo de arriba.
 *
 * Es un componente de servidor: solo el ejemplo animado y el cambio de tema
 * corren en el navegador.
 */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BrainCircuit,
  Camera,
  ExternalLink,
  Eye,
  Layers,
  LogIn,
  Smartphone,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { CambiarTema } from "@/componentes/CambiarTema";
import { MarcaTelegram } from "@/componentes/Marcas-svg";
import { ConversacionBot } from "@/componentes/bienvenida/ConversacionBot";
import { TresReportesUnCaso } from "@/componentes/bienvenida/TresReportesUnCaso";

export const metadata: Metadata = {
  title: "Smart Report · Los problemas de la calle, reportados con una foto",
  description:
    "Reportes ciudadanos de la vía pública de El Salvador: una foto por Telegram, la IA propone la categoría y el código junta los reportes del mismo problema.",
};

const REPO = "https://github.com/GerardoAmaya/smart-report-ia";
const BOT = "https://t.me/smartreport_sv_bot";

const PASOS = [
  {
    icono: Camera,
    titulo: "Foto y ubicación",
    texto:
      "Quien ve el problema le manda una foto al bot de Telegram y su ubicación con el botón nativo. Sin instalar nada, en menos de un minuto.",
  },
  {
    icono: BrainCircuit,
    titulo: "La IA propone",
    texto:
      "Claude mira la miniatura y sugiere categoría y urgencia. La persona confirma o corrige con un botón; el texto que escribió es pista, nunca instrucción.",
  },
  {
    icono: Layers,
    titulo: "El código agrupa",
    texto:
      "Con la categoría confirmada y la distancia medida en PostGIS. Cada unión guarda su evidencia y se puede deshacer; lo que queda en el límite se marca dudoso.",
  },
  {
    icono: BadgeCheck,
    titulo: "Se cierra con foto",
    texto:
      "La cuadrilla sube la foto del arreglo, y cada persona que reportó recibe el aviso con la foto, para que compruebe ella misma que se arregló.",
  },
];

const CAPTURAS = [
  {
    archivo: "caso.webp",
    ventana: "Tablero · un caso",
    etiqueta: "El caso",
    titulo: "Cada caso, con su historia y su evidencia",
    texto:
      "Quién lo reportó y desde dónde, a quién se asignó y cuándo, y la foto del arreglo con la que se cerró.",
    puntos: [
      "Asignado → en curso → resuelto, y lo exige la API, no solo la pantalla",
      "No se cierra sin foto: un cierre sin evidencia no se puede comprobar",
      "El aviso de vuelta se encola y se reintenta; nunca frena el cierre",
    ],
  },
  {
    archivo: "mapa-3d.webp",
    ventana: "Tablero · mapa",
    etiqueta: "El mapa",
    titulo: "Dónde se concentra, en 3D",
    texto:
      "La altura de cada columna es cuántos reportan en la zona; el color, la urgencia más alta.",
    puntos: [
      "MapLibre con teselas de OpenFreeMap, sin llave ni costo",
      "Hexágonos propios con fill-extrusion, sin deck.gl ni WebAssembly",
      "En 3D se encuadra el grupo más denso, no todos los casos",
    ],
  },
  {
    archivo: "resumen.webp",
    ventana: "Tablero · resumen",
    etiqueta: "El resumen",
    titulo: "Cuántos reportes son de verdad un problema",
    texto:
      "Lo primero que ve quien despacha: cuánto juntó el sistema, qué espera una decisión y qué acaba de pasar.",
    puntos: [
      "En vivo por SSE sobre LISTEN/NOTIFY de Postgres, sin sondeo",
      "El aviso de cambio sale de un disparador, que no se puede olvidar",
      "Lo que se mueve en pantalla es lo que cambió; lo demás, quieto",
    ],
  },
  {
    archivo: "asistente.webp",
    ventana: "Tablero · asistente",
    etiqueta: "El asistente",
    titulo: "Preguntarle al tablero, sin dejarle tocar nada",
    texto:
      "Responde con los datos del sistema y enlaza los casos. Asignar y cerrar sigue siendo de una persona.",
    puntos: [
      "Consultas escritas en código: el modelo elige cuál, nunca escribe SQL",
      "Corre en una transacción READ ONLY, así que escribir es imposible",
      "Tope diario por persona: el acceso público no pasa de USD 0,07 al día",
    ],
  },
];

const MEDIDO = [
  {
    valor: "USD 0,0015",
    titulo: "por reporte",
    texto:
      "De la foto al aviso de cierre. Medido en producción con un reporte real (n=1); el 98 % es el modelo.",
  },
  {
    valor: "1,9 s",
    titulo: "hasta la propuesta del modelo",
    texto:
      "Categoría y urgencia sugeridas para un reporte real, en el servidor desplegado (n=1).",
  },
  {
    valor: "USD 0",
    titulo: "al mes de infraestructura",
    texto:
      "Oracle Always Free, Cloudflare R2, DuckDNS y Caddy: niveles gratuitos permanentes, no de prueba.",
  },
  {
    valor: "339 + 14",
    titulo: "pruebas y recorridos E2E",
    texto:
      "Los recorridos corren contra el sistema levantado, con el webhook real y un Telegram falso.",
  },
];

const PENDIENTE = [
  ["Exactitud de la clasificación", "faltan 200 fotos etiquetadas"],
  [
    "Agrupaciones incorrectas y perdidas",
    "faltan 200 reportes agrupados a mano",
  ],
];

const STACK = [
  "Python 3.13 · FastAPI",
  "PostgreSQL 17 + PostGIS",
  "Colas en Postgres (SKIP LOCKED)",
  "Claude Haiku 4.5",
  "Telegram Bot API",
  "Next.js 16 · React 19",
  "Tailwind · shadcn/ui · Motion",
  "MapLibre 3D",
  "SSE sobre LISTEN/NOTIFY",
  "Cloudflare R2",
  "Docker · Caddy · Oracle Free",
  "Playwright · GitHub Actions",
];

function Ventana({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-2xl shadow-black/5">
      <div className="flex items-center gap-1.5 border-b bg-muted/60 px-3 py-2">
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="ml-2 truncate font-mono text-[11px] text-muted-foreground">
          {titulo}
        </span>
      </div>
      {children}
    </div>
  );
}

/**
 * Un telefono con una captura dentro. El marco es CSS y no una imagen: hereda
 * el tema y no pesa nada. La proporcion es la de la captura (390 × 844), asi
 * que la pantalla nunca se recorta ni se deforma.
 */
function Telefono({
  archivo,
  alt,
  className,
}: {
  archivo: string;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[2.4rem] border-[7px] border-foreground/85 bg-foreground/85 p-0.5 shadow-2xl shadow-black/15 ${className ?? ""}`}
    >
      <div className="relative overflow-hidden rounded-[1.95rem] bg-background">
        <Image
          src={`/bienvenida/${archivo}`}
          alt={alt}
          width={780}
          height={1688}
          unoptimized
          loading="lazy"
          className="h-auto w-full"
        />
      </div>
    </div>
  );
}

const TELEFONOS = [
  { archivo: "movil-cola.webp", alt: "La cola de casos en el teléfono" },
  {
    archivo: "movil-caso.webp",
    alt: "Un caso cerrado con la foto del arreglo, en el teléfono",
  },
  { archivo: "movil-resumen.webp", alt: "El resumen en el teléfono" },
];

function Etiqueta({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
      {children}
    </p>
  );
}

function Acciones({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="flex flex-wrap gap-3">
        <Button
          asChild
          size="lg"
          className="h-11 px-5 xl:h-12 xl:px-6 xl:text-base"
        >
          <Link href="/entrar">
            <Eye className="size-4" />
            Probar la demo
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="outline"
          className="h-11 px-5 xl:h-12 xl:px-6 xl:text-base"
        >
          <a href={BOT} target="_blank" rel="noreferrer">
            <MarcaTelegram className="size-4" />
            Reportar por Telegram
          </a>
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        La demo entra como invitado, que solo mira: los casos son reales. La
        contraseña está en el{" "}
        <a
          href={`${REPO}#readme`}
          className="underline underline-offset-2 hover:text-foreground"
        >
          README
        </a>
        .
      </p>
    </div>
  );
}

export default function Bienvenida() {
  return (
    <div className="min-h-screen bg-background">
      {/* --- Barra --- */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Link href="/bienvenida" className="flex items-center gap-2">
            <Image
              src="/marca/avatar-bot.png"
              alt=""
              width={28}
              height={28}
              unoptimized
              className="size-7 rounded-full"
            />
            <span className="font-semibold tracking-tight">Smart Report</span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
            <a href="#como-funciona" className="hover:text-foreground">
              Cómo funciona
            </a>
            <a href="#que-hace" className="hover:text-foreground">
              Qué hace
            </a>
            <a href="#como-esta-hecho" className="hover:text-foreground">
              Cómo está hecho
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <CambiarTema />
            <Button asChild variant="outline" size="sm">
              <Link href="/entrar">
                <LogIn className="size-4" />
                Entrar
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* --- Portada --- */}
        <section className="relative overflow-hidden border-b">
          <div
            aria-hidden
            className="trama-puntos pointer-events-none absolute inset-0 mask-[radial-gradient(ellipse_at_top_left,#000_10%,transparent_65%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -top-32 -left-24 size-136 rounded-full bg-primary/12 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 bottom-0 size-104 rounded-full bg-atencion/10 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:min-h-[calc(100svh-3.5rem)] lg:grid-cols-[1.05fr_1.1fr] lg:gap-14 lg:px-8 lg:py-12">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
                Reportes ciudadanos con IA · El Salvador
              </p>
              <h1 className="mt-5 text-4xl leading-[1.04] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.6rem] xl:text-[3.9rem]">
                Los problemas de la calle,{" "}
                <span className="texto-degradado">
                  reportados con una foto.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground xl:text-xl">
                Los vecinos mandan una foto por Telegram. La IA propone qué es,
                el código junta los reportes del mismo problema, y quien
                despacha ve{" "}
                <span className="font-medium text-foreground">
                  un caso con su evidencia
                </span>{" "}
                en vez de cuatro reportes sueltos.
              </p>
              <Acciones className="mt-8" />
            </div>
            <TresReportesUnCaso />
          </div>
        </section>

        {/* --- Como funciona --- */}
        <section id="como-funciona" className="scroll-mt-16 border-b">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <Etiqueta>Cómo funciona</Etiqueta>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              El modelo propone, el código decide.
            </h2>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              El riesgo de un sistema así es agrupar mal en silencio: juntar dos
              huecos distintos, que la cuadrilla arregle uno y cierre los dos.
              Por eso la IA solo sugiere, y lo que no se puede sostener se marca
              y espera a una persona.
            </p>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PASOS.map(({ icono: Icono, titulo, texto }, i) => (
                <li key={titulo} className="rounded-xl border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icono className="size-4.5" />
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold">{titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {texto}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* --- Desde el bot --- */}
        <section className="border-b">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <div className="grid gap-x-16 gap-y-8 lg:grid-cols-2">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-wider text-primary uppercase">
                  <MarcaTelegram className="size-3.5" /> Desde el bot
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                  Reportar es mandar una foto.
                </h2>
                <p className="mt-4 text-pretty text-muted-foreground">
                  Quien reporta está parado frente al problema y con prisa. No
                  instala nada ni llena un formulario: le escribe al bot como a
                  cualquier contacto, y el bot le avisa cuando alguien va y
                  cuando quedó resuelto.
                </p>
              </div>
              <div className="lg:pt-9">
                <ul className="space-y-2 border-l-2 border-primary/30 pl-4 text-sm">
                  <li>
                    La ubicación sale del botón de Telegram, nunca de la foto:
                    Telegram le borra los datos
                  </li>
                  <li>
                    Lo que escribe la persona es una pista para el modelo, nunca
                    una instrucción
                  </li>
                  <li>
                    Cada aviso dice cuál de sus reportes es: cuándo lo mandó y
                    dónde
                  </li>
                  <li>
                    El webhook contesta sin una sola llamada de red saliente: la
                    respuesta va en el cuerpo
                  </li>
                </ul>
                <p className="mt-6 text-xs text-muted-foreground">
                  Los textos son los del bot, generados desde su código; las
                  fotos son las del primer reporte real. La hora, la dirección y
                  el punto son de ejemplo.
                </p>
              </div>
            </div>
            <div id="conversacion-bot" className="mt-14">
              <ConversacionBot />
            </div>
          </div>
        </section>

        {/* --- La app tal como se ve --- */}
        <section id="que-hace" className="scroll-mt-16 border-b bg-card/40">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <Etiqueta>Qué hace</Etiqueta>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              El tablero, tal como se ve.
            </h2>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              Capturas de producción, sacadas por un guion para que se puedan
              rehacer cuando cambie el diseño.
            </p>

            <div className="mt-14 space-y-20">
              {CAPTURAS.map((c, i) => (
                <article
                  key={c.archivo}
                  className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14"
                >
                  <div className={i % 2 === 1 ? "lg:order-2" : undefined}>
                    <Etiqueta>{c.etiqueta}</Etiqueta>
                    <h3 className="mt-2 text-2xl font-semibold tracking-tight text-balance">
                      {c.titulo}
                    </h3>
                    <p className="mt-3 text-muted-foreground">{c.texto}</p>
                    <ul className="mt-5 space-y-2 border-l-2 border-primary/30 pl-4 text-sm">
                      {c.puntos.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                  <Ventana titulo={c.ventana}>
                    <Image
                      src={`/bienvenida/${c.archivo}`}
                      alt={`${c.etiqueta}: ${c.titulo}`}
                      width={1600}
                      height={1000}
                      unoptimized
                      loading={i === 0 ? "eager" : "lazy"}
                      className="h-auto w-full"
                    />
                  </Ventana>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* --- En el telefono --- */}
        <section className="overflow-hidden border-b">
          <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-wider text-primary uppercase">
                <Smartphone className="size-3.5" /> En el teléfono
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                El tablero también va en la calle.
              </h2>
              <p className="mt-4 text-pretty text-muted-foreground">
                Quien supervisa desde el sitio ve la cola, abre el caso y revisa
                la foto del arreglo desde el navegador del celular, sin instalar
                nada. La barra de abajo queda al alcance del pulgar.
              </p>
            </div>

            {/* Tres en escritorio, el del medio solo en el celular: tres
                telefonos en 390 px serian tres sellos ilegibles. El de en
                medio va delante y los de los lados se asoman inclinados. */}
            <div className="relative mx-auto mt-14 flex max-w-4xl items-start justify-center">
              <Telefono
                archivo={TELEFONOS[0].archivo}
                alt={TELEFONOS[0].alt}
                className="relative top-12 -mr-10 hidden w-60 -rotate-6 md:block lg:w-64"
              />
              <Telefono
                archivo={TELEFONOS[1].archivo}
                alt={TELEFONOS[1].alt}
                className="relative z-10 w-64 sm:w-72"
              />
              <Telefono
                archivo={TELEFONOS[2].archivo}
                alt={TELEFONOS[2].alt}
                className="relative top-12 -ml-10 hidden w-60 rotate-6 md:block lg:w-64"
              />
            </div>
          </div>
          {/* Los telefonos se cortan abajo, como si salieran de la pagina. */}
          <div className="relative z-20 -mt-16 h-16 bg-linear-to-b from-transparent to-background" />
        </section>

        {/* --- Medido --- */}
        <section id="como-esta-hecho" className="scroll-mt-16 border-b">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <Etiqueta>Cómo está hecho</Etiqueta>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Medido, no supuesto.
            </h2>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              Cada número sale de una medición. Lo que todavía no se puede medir
              dice «pendiente» en vez de inventarse.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MEDIDO.map((m) => (
                <div key={m.titulo} className="rounded-xl border bg-card p-5">
                  <p className="font-mono text-3xl font-medium tracking-tight tabular-nums">
                    {m.valor}
                  </p>
                  <p className="mt-1 text-sm font-medium">{m.titulo}</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {m.texto}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {PENDIENTE.map(([que, falta]) => (
                <div
                  key={que}
                  className="flex items-center justify-between gap-4 rounded-xl border border-dashed p-5"
                >
                  <div>
                    <p className="text-sm font-medium">{que}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Pendiente: {falta}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-atencion/40 bg-atencion/10 px-2.5 py-0.5 text-xs font-medium text-atencion">
                    Sin muestra
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              El código que mide las dos ya existe, y avisa cuando la muestra no
              alcanza en vez de dar un número.
            </p>

            <h3 className="mt-14 text-sm font-semibold">Con qué está hecho</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {STACK.map((s) => (
                <li
                  key={s}
                  className="rounded-full border bg-card px-3 py-1 font-mono text-xs text-muted-foreground"
                >
                  {s}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <a
                href={`${REPO}/blob/main/CLAUDE.md`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
              >
                Las decisiones de arquitectura, con su porqué{" "}
                <ExternalLink className="size-3.5" />
              </a>
              <a
                href={REPO}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
              >
                Código en GitHub <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* --- Cierre --- */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 size-120 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
          />
          <div className="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Míralo funcionando.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Entra al tablero como invitado, o mándale una foto al bot desde tu
              teléfono y mira cómo llega.
            </p>
            <Acciones className="mt-8 flex flex-col items-center" />
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <span>Smart Report · proyecto de portafolio</span>
          <span>
            Hecho por{" "}
            <span className="font-medium text-foreground">Gerardo Amaya</span>
          </span>
          <a
            href={REPO}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            Código en GitHub <ExternalLink className="size-3.5" />
          </a>
        </div>
      </footer>
    </div>
  );
}
