// Página /barrios/laureles-medellin: las barberías de un barrio, en el mapa
// y en una lista con su logo, estrellas, si están abiertas, cómo llegar y reservar.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import Mapa, { type Punto } from "@/components/Mapa";
import MarcaTurnosYa from "@/components/turnosya/Marca";
import TarjetaBarberia, { ESTADOS } from "@/components/turnosya/TarjetaBarberia";
import { crearClientePublico } from "@/lib/barberia";
import { cargarBarberias } from "@/lib/directorio";

export const dynamic = "force-dynamic";

async function buscarBarrio(slug: string) {
  if (!/^[a-z0-9-]{2,80}$/.test(slug)) return null;
  const { data } = await crearClientePublico().from("barrios").select("nombre, ciudad").eq("slug", slug).maybeSingle();
  return data as { nombre: string; ciudad: string } | null;
}

export async function generateMetadata({ params }: { params: Promise<{ barrio: string }> }): Promise<Metadata> {
  const barrio = await buscarBarrio((await params).barrio);
  return {
    title: barrio ? `Barberías en ${barrio.nombre}, ${barrio.ciudad} | TurnosYa` : "Barrio no encontrado",
    description: barrio ? `Reserva tu corte en las barberías de ${barrio.nombre}. Mira cuáles están abiertas ahora.` : undefined,
  };
}

export default async function PaginaBarrio({ params }: { params: Promise<{ barrio: string }> }) {
  const slug = (await params).barrio;
  const barrio = await buscarBarrio(slug);
  if (!barrio) notFound();

  const barberias = await cargarBarberias(slug);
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

  return (
    <div className="min-h-svh bg-ty text-white">
      <main className="mx-auto max-w-md px-4 pt-5 pb-10 md:max-w-3xl md:px-8 lg:max-w-5xl">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label="TurnosYa, inicio">
            <MarcaTurnosYa tamano="text-xl" icono="h-7 w-7" />
          </Link>
          <Link href="/" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-ya">
            <ChevronLeft size={16} />
            Otros barrios
          </Link>
        </header>

        <h1 className="mt-8 font-marca text-5xl leading-none tracking-wide uppercase">{barrio.nombre}</h1>
        <p className="mt-2 text-sm text-zinc-400">
          {barrio.ciudad} ·{" "}
          {barberias.length === 0 ? (
            "todavía no hay barberías"
          ) : (
            <>
              {barberias.length} barbería(s), <span className="font-semibold text-ya">{abiertas} abierta(s) ahora</span>
            </>
          )}
        </p>

        {puntos.length > 0 && (
          <div className="mt-5">
            <Mapa puntos={puntos} />
          </div>
        )}

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {barberias.map((b) => (
            <TarjetaBarberia key={b.slug} b={b} acciones />
          ))}
        </div>

        {barberias.length === 0 && (
          <p className="mt-8 text-center text-sm text-zinc-400">
            Muy pronto habrá barberías en {barrio.nombre}.{" "}
            <Link href="/" className="text-ya underline">
              Mira otros barrios
            </Link>
          </p>
        )}
      </main>
    </div>
  );
}
