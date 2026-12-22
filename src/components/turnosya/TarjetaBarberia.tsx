// La tarjeta de una barbería en el directorio: logo y nombre, si está abierta,
// estrellas, dónde queda y el botón para reservar.
import Link from "next/link";
import { CalendarPlus, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import Estrellas from "@/components/Estrellas";
import LogoBarberia from "./LogoBarberia";
import { enlaceComoLlegar, enlaceLlamar, enlaceWhatsApp, formatoHoraSola } from "@/lib/formato";

export type DatosTarjeta = {
  slug: string;
  nombre: string;
  logo: string | null;
  foto?: string | null;
  direccion: string | null;
  telefono: string | null;
  latitud: number | null;
  longitud: number | null;
  barrio: string;
  promedio: number | null;
  calificaciones: number;
  estado: "abierta" | "descanso" | "cerrada";
  abre: string | null;
  cierra: string | null;
};

export const ESTADOS = {
  abierta: { texto: "Abierta", clase: "bg-ya/15 text-ya", color: "verde" },
  descanso: { texto: "En descanso", clase: "bg-amber-400/15 text-amber-300", color: "ambar" },
  cerrada: { texto: "Cerrada", clase: "bg-white/10 text-zinc-400", color: "gris" },
} as const;

// 0.3 -> "a 300 m", 2.46 -> "a 2,5 km"
export function textoDistancia(km: number) {
  if (km < 1) return `a ${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `a ${km.toFixed(1).replace(".", ",")} km`;
}

export default function TarjetaBarberia({
  b,
  distancia,
  mostrarBarrio = false,
  acciones = false,
}: {
  b: DatosTarjeta;
  distancia?: number;
  mostrarBarrio?: boolean;
  acciones?: boolean;
}) {
  const estado = ESTADOS[b.estado];
  const llegar = enlaceComoLlegar(b);
  const boton = "flex items-center justify-center gap-1.5 rounded-lg bg-ty-sub py-2.5 text-sm";

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-ty-tarjeta p-4">
      {b.foto && (
        // La foto del local arriba de la tarjeta, si la barbería subió una.
        <Link href={`/${b.slug}`} className="-mx-4 -mt-4 mb-4 block h-32 sm:h-36" aria-hidden tabIndex={-1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.foto} alt="" loading="lazy" className="h-full w-full object-cover" />
        </Link>
      )}
      <div className="flex items-center gap-3">
        <LogoBarberia logo={b.logo} nombre={b.nombre} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link href={`/${b.slug}`} className="truncate text-lg leading-tight font-bold hover:underline">
              {b.nombre}
            </Link>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${estado.clase}`}>{estado.texto}</span>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-zinc-400">
            {b.promedio !== null ? (
              <>
                <Estrellas valor={b.promedio} tamano={12} />
                <span className="font-semibold text-white">{b.promedio.toFixed(1)}</span>
                <span>({b.calificaciones})</span>
              </>
            ) : (
              <span>Nueva</span>
            )}
            {distancia !== undefined && <span className="font-semibold text-ya">· {textoDistancia(distancia)}</span>}
          </p>
        </div>
      </div>

      {(b.direccion || mostrarBarrio) && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-zinc-300">
          <MapPin size={14} className="shrink-0 text-zinc-500" />
          <span className="min-w-0">
            {b.direccion}
            {mostrarBarrio && (
              <span className="font-semibold text-white">
                {b.direccion ? " · " : ""}
                {b.barrio}
              </span>
            )}
          </span>
        </p>
      )}
      <p className="mt-1 text-xs text-zinc-500">
        {b.abre && b.cierra ? `Hoy de ${formatoHoraSola(b.abre)} a ${formatoHoraSola(b.cierra)}` : "Hoy no abre"}
      </p>

      {/* mt-auto: en computador las tarjetas van en fila y el botón queda abajo en todas. */}
      <div className="mt-auto" />
      <Link
        href={`/${b.slug}/reservar`}
        className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-ya py-3 font-bold text-ty uppercase"
      >
        <CalendarPlus size={18} />
        Reservar
      </Link>
      {acciones && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {llegar && (
            <a href={llegar} target="_blank" rel="noopener" className={boton}>
              <Navigation size={15} />
              Llegar
            </a>
          )}
          {b.telefono && (
            <a href={enlaceLlamar(b.telefono)} className={boton}>
              <Phone size={15} />
              Llamar
            </a>
          )}
          {b.telefono && (
            <a href={enlaceWhatsApp(b.telefono)} className={boton}>
              <MessageCircle size={15} />
              WhatsApp
            </a>
          )}
        </div>
      )}
    </article>
  );
}
