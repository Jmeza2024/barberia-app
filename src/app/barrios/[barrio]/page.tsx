// Página /barrios/laureles-medellin: las barberías de un barrio, en el mapa
// y en una lista, con sus estrellas, si están abiertas ahora, cómo llegar
// y el botón para reservar.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, ChevronLeft, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import Estrellas from "@/components/Estrellas";
import Mapa, { type Punto } from "@/components/Mapa";
import { crearClientePublico } from "@/lib/barberia";
import { enlaceComoLlegar, enlaceLlamar, enlaceWhatsApp, formatoHoraSola } from "@/lib/formato";

export const dynamic = "force-dynamic";

type Fila = {
  slug: string;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  latitud: number | null;
  longitud: number | null;
  promedio: number | null;
  calificaciones: number;
  estado: "abierta" | "descanso" | "cerrada";
  abre: string | null;
  cierra: string | null;
};

const ESTADOS = {
  abierta: { texto: "Abierta ahora", clase: "bg-emerald-950/70 text-emerald-200", color: "verde" },
  descanso: { texto: "En descanso", clase: "bg-amber-950/70 text-amber-200", color: "ambar" },
  cerrada: { texto: "Cerrada ahora", clase: "bg-zinc-800 text-zinc-300", color: "gris" },
} as const;

async function buscarBarrio(slug: string) {
  if (!/^[a-z0-9-]{2,80}$/.test(slug)) return null;
  const { data } = await crearClientePublico().from("barrios").select("nombre, ciudad").eq("slug", slug).maybeSingle();
  return data as { nombre: string; ciudad: string } | null;
}

export async function generateMetadata({ params }: { params: Promise<{ barrio: string }> }): Promise<Metadata> {
  const barrio = await buscarBarrio((await params).barrio);
  return { title: barrio ? `Barberías en ${barrio.nombre}, ${barrio.ciudad}` : "Barrio no encontrado" };
}

export default async function PaginaBarrio({ params }: { params: Promise<{ barrio: string }> }) {
  const slug = (await params).barrio;
  const barrio = await buscarBarrio(slug);
  if (!barrio) notFound();

  const { data } = await crearClientePublico().rpc("barberias_del_barrio", { p_slug: slug });
  const barberias = (data as Fila[] | null) ?? [];
  const abiertas = barberias.filter((b) => b.estado === "abierta").length;

  const puntos: Punto[] = barberias
    .filter((b) => b.latitud !== null && b.longitud !== null)
    .map((b) => ({
      lat: b.latitud!,
      lng: b.longitud!,
      titulo: b.nombre,
      detalle: ESTADOS[b.estado].texto,
      enlace: `/${b.slug}`,
      color: ESTADOS[b.estado].color,
    }));

  const boton = "flex items-center justify-center gap-1.5 rounded-lg border border-zinc-600/60 bg-black/30 py-2.5 text-sm";

  return (
    <main className="publico mx-auto min-h-svh max-w-md px-4 py-8">
      <Link href="/barrios" className="inline-flex items-center gap-1 text-sm text-suave hover:text-texto">
        <ChevronLeft size={16} />
        Otros barrios
      </Link>
      <h1 className="texto-plata mt-4 text-3xl font-bold tracking-[0.06em] uppercase">{barrio.nombre}</h1>
      <p className="text-sm text-suave">
        {barrio.ciudad} ·{" "}
        {barberias.length === 0
          ? "todavía no hay barberías"
          : `${barberias.length} barbería(s), ${abiertas} abierta(s) ahora`}
      </p>

      {puntos.length > 0 && (
        <div className="mt-5">
          <Mapa puntos={puntos} />
        </div>
      )}

      <ul className="mt-5 space-y-3">
        {barberias.map((b) => {
          const estado = ESTADOS[b.estado];
          const llegar = enlaceComoLlegar(b);
          return (
            <li key={b.slug} className="rounded-2xl border border-borde bg-tarjeta p-4">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/${b.slug}`} className="text-lg font-semibold hover:underline">
                  {b.nombre}
                </Link>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${estado.clase}`}>
                  {estado.texto}
                </span>
              </div>
              {b.promedio !== null && (
                <p className="mt-1 flex items-center gap-1.5 text-sm">
                  <Estrellas valor={Number(b.promedio)} tamano={14} />
                  <span className="font-semibold">{Number(b.promedio).toFixed(1)}</span>
                  <span className="text-suave">({b.calificaciones})</span>
                </p>
              )}
              {b.direccion && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-suave">
                  <MapPin size={14} />
                  {b.direccion}
                </p>
              )}
              <p className="mt-1 text-xs text-suave">
                {b.abre && b.cierra
                  ? `Hoy abre de ${formatoHoraSola(b.abre)} a ${formatoHoraSola(b.cierra)}`
                  : "Hoy no abre"}
              </p>

              <Link
                href={`/${b.slug}/reservar`}
                className="boton-plata mt-3 flex items-center justify-center gap-2 rounded-xl py-3 font-semibold uppercase"
              >
                <CalendarPlus size={18} />
                Reservar
              </Link>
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
            </li>
          );
        })}
      </ul>
    </main>
  );
}
