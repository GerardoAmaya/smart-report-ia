/**
 * La conversacion con el bot, dibujada y no capturada.
 *
 * Los textos salen de `conversacion-bot.json`, que arma el backend llamando a
 * las mismas funciones que usa el bot (`python -m app.conversacion_bot`). Una
 * captura de Telegram envejecia con cada cambio de un texto y exigia un
 * telefono y un reporte real para rehacerla; esto se regenera con un comando y
 * dice exactamente lo que el bot dice.
 *
 * Las dos fotos son las reales del primer reporte en produccion: el bache y la
 * foto del arreglo con que se cerro. La hora, la direccion y el punto son de
 * ejemplo, y la pagina lo dice.
 *
 * El estilo es el de un chat cualquiera, no una copia de Telegram: sin su logo
 * ni su fondo. Lo que importa es lo que se lee.
 */
import Image from "next/image";
import { Check, CheckCheck, RotateCw } from "lucide-react";

import conversacion from "./conversacion-bot.json";

type Mensaje = {
  de: "bot" | "persona";
  texto?: string;
  foto?: "bache" | "arreglo";
  ubicacion?: boolean;
  botones?: string[];
  hora: string;
  reemplaza?: boolean;
};

const FOTOS = {
  bache: {
    src: "/bienvenida/bot-bache.webp",
    alt: "La foto del bache que mandó quien reportó",
    ancho: 600,
    alto: 400,
  },
  arreglo: {
    src: "/bienvenida/bot-arreglo.webp",
    alt: "La foto del arreglo que subió la cuadrilla",
    ancho: 600,
    alto: 400,
  },
};

/** Las URL se ven como enlace, sin serlo: es una ilustracion. */
function ConEnlaces({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(/(https?:\/\/\S+)/).map((parte, i) =>
        /^https?:\/\//.test(parte) ? (
          <span
            key={i}
            className="break-all text-sky-300 underline underline-offset-2"
          >
            {parte}
          </span>
        ) : (
          <span key={i}>{parte}</span>
        ),
      )}
    </>
  );
}

function MapaChico() {
  return (
    <svg viewBox="0 0 200 100" className="block h-auto w-full" aria-hidden>
      <rect width="200" height="100" fill="#f3efe2" />
      <path
        d="M-5 90 L80 60 L210 75"
        stroke="#f2c45a"
        strokeWidth="9"
        fill="none"
      />
      <path d="M60 -5 L95 130" stroke="#ffffff" strokeWidth="6" fill="none" />
      <path d="M130 -5 L120 130" stroke="#ffffff" strokeWidth="5" fill="none" />
      <path d="M-5 30 L210 20" stroke="#ffffff" strokeWidth="4" fill="none" />
      <rect x="140" y="85" width="40" height="22" rx="3" fill="#cfe3c4" />
      <rect x="15" y="40" width="30" height="16" rx="3" fill="#e2ddd0" />
      <path
        d="M100 38 c-9 0 -15 7 -15 15 c0 11 15 24 15 24 s15 -13 15 -24 c0 -8 -6 -15 -15 -15z"
        fill="#d9483b"
      />
      <circle cx="100" cy="53" r="5" fill="#7a1f17" />
    </svg>
  );
}

function Burbuja({ m }: { m: Mensaje }) {
  const persona = m.de === "persona";
  const foto = m.foto ? FOTOS[m.foto] : null;
  return (
    <div className={persona ? "flex justify-end" : "flex justify-start"}>
      {/* Lo que lleva foto o mapa va mas angosto: a lo ancho, la foto sola
          ocupaba medio telefono y empujaba el resto fuera. */}
      <div className={(foto || m.ubicacion) && !m.texto ? "w-[66%]" : "max-w-[86%]"}>
        {m.reemplaza && (
          <p className="mb-1 flex items-center gap-1 pl-1 text-[10px] text-white/50">
            <RotateCw className="size-2.5" /> Al tocar «Sí», la propuesta queda
            así:
          </p>
        )}
        <div
          className={
            persona
              ? "overflow-hidden rounded-2xl rounded-br-md bg-[#2b5278] text-white"
              : "overflow-hidden rounded-2xl rounded-bl-md bg-[#212d3b] text-white"
          }
        >
          {foto && (
            <Image
              src={foto.src}
              alt={foto.alt}
              width={foto.ancho}
              height={foto.alto}
              unoptimized
              loading="lazy"
              className="h-auto w-full"
            />
          )}
          {m.ubicacion && <MapaChico />}
          {m.texto && (
            <p className="px-3 pt-2 text-[12.5px] leading-snug whitespace-pre-line">
              <ConEnlaces texto={m.texto} />
            </p>
          )}
          <p
            className={`flex items-center justify-end gap-1 px-3 pb-1.5 text-[10px] text-white/50 ${
              m.texto ? "" : "pt-1"
            }`}
          >
            {m.hora}
            {persona && <CheckCheck className="size-3" />}
          </p>
        </div>
        {m.botones && (
          <div className="mt-1 grid gap-1">
            {m.botones.map((b, i) => (
              <span
                key={b}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[12px] font-medium text-white ${
                  i === 0 ? "bg-[#3a6d99]" : "bg-[#2a3a4c]"
                }`}
              >
                {i === 0 && <Check className="size-3" />}
                {b}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Un telefono con un chat dentro. Pegado abajo, como un chat de verdad: si no
 * cabe todo, lo que se corta es lo mas viejo, arriba.
 */
function TelefonoChat({
  titulo,
  mensajes,
}: {
  titulo: string;
  mensajes: Mensaje[];
}) {
  return (
    <div className="w-full max-w-[19.5rem] rounded-[2.4rem] border-[7px] border-foreground/85 bg-foreground/85 p-0.5 shadow-2xl shadow-black/15">
      <div className="flex aspect-[390/810] flex-col overflow-hidden rounded-[1.95rem] bg-[#0e1621]">
        <div className="flex items-center gap-2.5 border-b border-white/10 bg-[#17212b] px-4 py-3">
          <Image
            src="/marca/avatar-bot.png"
            alt=""
            width={32}
            height={32}
            unoptimized
            className="size-8 rounded-full"
          />
          <div className="leading-tight">
            <p className="text-[13px] font-semibold text-white">Smart Report</p>
            <p className="text-[11px] text-white/50">{titulo}</p>
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-3">
          {mensajes.map((m, i) => (
            <Burbuja key={i} m={m} />
          ))}
        </div>
      </div>
    </div>
  );
}

const reportar = conversacion.reportar as Mensaje[];
const avisos = conversacion.avisos as Mensaje[];

// Tres momentos y no la conversacion entera: completa no cabe en un telefono,
// y cortada se perdia justo lo que mas importa, la foto y la ubicacion.
const MOMENTOS = [
  {
    mensajes: reportar.filter((m) => !m.botones && !m.reemplaza),
    texto: "La foto, y la ubicación con el botón nativo de Telegram.",
  },
  {
    mensajes: reportar.filter((m) => m.botones || m.reemplaza),
    texto:
      "La propuesta del modelo, que la persona confirma o corrige con un botón.",
  },
  {
    mensajes: avisos.filter((m) => m.foto),
    texto:
      "Al cerrar, el aviso con la foto del arreglo. Antes le llegan «asignado» y «en curso».",
  },
];

export function ConversacionBot() {
  return (
    <div className="grid justify-items-center gap-10 md:grid-cols-3 md:gap-6 lg:gap-10">
      {MOMENTOS.map(({ mensajes, texto }, i) => (
        <figure key={i} className="flex w-full flex-col items-center">
          <TelefonoChat titulo="bot" mensajes={mensajes} />
          <figcaption className="mt-4 flex max-w-xs gap-2 text-sm text-muted-foreground">
            <span className="font-mono text-xs text-primary">0{i + 1}</span>
            <span>{texto}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
