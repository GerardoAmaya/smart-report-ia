"use client";

/**
 * El ejemplo animado de la bienvenida: tres fotos del mismo bache llegan por
 * Telegram y el codigo decide, una por una, que hace con cada una.
 *
 * Es una ilustracion y lo dice: debajo de la pagina van las capturas de verdad.
 * Los datos son inventados a proposito —no hay direccion ni hora real— y la
 * regla que muestra es la de verdad: menos de 30 m se junta; entre 30 y 80 m
 * abre su propio caso marcado como dudoso, con el candidato anotado. El
 * contador del caso no lo suma: decir «3 reportes» seria agrupar por la
 * puerta de atras justo lo que el sistema se niega a agrupar.
 *
 * Lo que todavia no llego se ve como hueco y no como nada: el HTML del servidor
 * trae la estructura entera, y una captura o un buscador que no corra el
 * guion no ve una caja vacia. Se reproduce una vez y se queda quieto; con
 * «reducir movimiento» se ve directamente el final.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, CircleAlert, MapPin, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const FINAL = 4;
// Cuando aparece cada paso, en milisegundos desde que arranca.
const TIEMPOS = [500, 2100, 3800, 5000];

type Reporte = {
  hora: string;
  giro: number;
  decision: "abre" | "junta" | "duda";
  distancia?: string;
  regla: string;
};

const REPORTES: Reporte[] = [
  { hora: "7:42", giro: -4, decision: "abre", regla: "Abre el caso" },
  {
    hora: "8:05",
    giro: 3,
    decision: "junta",
    distancia: "a 12 m",
    regla: "Menos de 30 m y misma categoría: se juntan",
  },
  {
    hora: "9:31",
    giro: -2,
    decision: "duda",
    distancia: "a 54 m",
    regla: "Entre 30 y 80 m: no se junta solo. Queda aparte, marcado como dudoso, hasta que una persona decida",
  },
];

/** Un bache dibujado: asfalto, la linea del carril y el hueco. */
function Bache({ giro, className }: { giro: number; className?: string }) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden>
      <defs>
        <linearGradient id={`asfalto-${giro}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a8f92" />
          <stop offset="1" stopColor="#5d6266" />
        </linearGradient>
      </defs>
      <rect width="120" height="90" fill={`url(#asfalto-${giro})`} />
      <path d="M58 0 L62 90" stroke="#e9d9a8" strokeWidth="3" strokeDasharray="10 9" />
      <g transform={`rotate(${giro * 4} 60 55)`}>
        <ellipse cx="60" cy="56" rx="30" ry="15" fill="#3b3f42" />
        <ellipse cx="62" cy="58" rx="22" ry="9" fill="#26292b" />
        <path d="M30 54 l-7 -3 M88 60 l8 2 M45 68 l-4 5" stroke="#3b3f42" strokeWidth="2" />
      </g>
    </svg>
  );
}

function Burbuja({ r, llego }: { r: Reporte; llego: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl rounded-br-md border p-2 pr-3 transition-colors duration-300 xl:gap-4 xl:p-2.5",
        llego ? "bg-primary/10 border-primary/25" : "border-dashed bg-transparent",
      )}
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl xl:size-16">
        <AnimatePresence initial={false}>
          {llego ? (
            <motion.div
              key="foto"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <Bache giro={r.giro} className="size-14 xl:size-16" />
            </motion.div>
          ) : (
            <div className="size-14 bg-muted xl:size-16" />
          )}
        </AnimatePresence>
      </div>
      <div className="min-w-0 text-xs leading-snug xl:text-sm">
        <p className={cn("font-medium whitespace-nowrap", !llego && "text-muted-foreground")}>
          {llego ? "Foto y ubicación" : "Esperando…"}
        </p>
        <p className="font-mono text-muted-foreground">{r.hora}</p>
      </div>
    </div>
  );
}

function Fila({ r, visible }: { r: Reporte; visible: boolean }) {
  const icono =
    r.decision === "duda" ? (
      <CircleAlert className="size-4 text-atencion" />
    ) : (
      <Check className="size-4 text-primary" />
    );
  return (
    <div className="relative min-h-14 xl:min-h-16">
      {!visible && <div className="h-14 rounded-lg border border-dashed xl:h-16" />}
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-3 xl:p-3.5",
              r.decision === "duda" && "border-atencion/40 bg-atencion/8",
            )}
          >
            <span className="mt-0.5">{icono}</span>
            <div className="min-w-0 text-sm leading-snug xl:text-[0.95rem]">
              <p className="font-medium">
                Reporte de las {r.hora}
                {r.distancia && (
                  <span className="font-normal text-muted-foreground"> · {r.distancia}</span>
                )}
              </p>
              <p className="text-muted-foreground">{r.regla}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TresReportesUnCaso({ className }: { className?: string }) {
  const reducido = useReducedMotion();
  const [avance, setAvance] = useState(0);
  const [vuelta, setVuelta] = useState(0);
  // Con movimiento reducido se ve el final, sin pasar por los pasos.
  const paso = reducido ? FINAL : avance;

  useEffect(() => {
    if (reducido) return;
    const relojes = TIEMPOS.map((t, i) => setTimeout(() => setAvance(i + 1), t));
    return () => relojes.forEach(clearTimeout);
  }, [reducido, vuelta]);

  const juntos = paso >= 2 ? 2 : paso >= 1 ? 1 : 0;

  return (
    <figure className={cn("w-full", className)}>
      <div className="grid gap-4 rounded-2xl border bg-card/80 p-4 shadow-xl shadow-primary/5 backdrop-blur sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:p-5 xl:gap-6 xl:p-7">
        {/* Lo que llega por Telegram */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase xl:text-xs">
            Llega por Telegram
          </p>
          {REPORTES.map((r, i) => (
            <Burbuja key={r.hora} r={r} llego={paso > i} />
          ))}
        </div>

        {/* Lo que decide el codigo */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase xl:text-xs">
              El caso
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-urgente/30 bg-urgente/10 px-2 py-0.5 text-[11px] font-medium text-urgente">
              <span className="size-1.5 rounded-full bg-urgente" />
              Urgente
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold tracking-tight xl:text-lg">Calle o acera</p>
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {juntos} {juntos === 1 ? "reporte" : "reportes"}
            </p>
          </div>
          <p className="-mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" /> El punto que mandó cada persona
          </p>
          {REPORTES.map((r, i) => (
            <Fila key={r.hora} r={r} visible={paso > i} />
          ))}
        </div>
      </div>

      <figcaption className="mt-3 flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
        <span>Ejemplo animado. Más abajo, capturas de la app de verdad.</span>
        {!reducido && (
          <button
            type="button"
            onClick={() => {
              setAvance(0);
              setVuelta((v) => v + 1);
            }}
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 transition-opacity hover:text-foreground",
              paso < FINAL && "pointer-events-none opacity-0",
            )}
            tabIndex={paso < FINAL ? -1 : 0}
          >
            <RotateCcw className="size-3" /> Ver de nuevo
          </button>
        )}
      </figcaption>
    </figure>
  );
}
