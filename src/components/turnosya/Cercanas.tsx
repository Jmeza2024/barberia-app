"use client";
// "Usar mi ubicación": pide la ubicación del celular y ordena las barberías
// de la más cercana a la más lejana. La ubicación no sale del celular.
// Sin ubicación, muestra primero las abiertas y las mejor calificadas.
import { useState } from "react";
import { LoaderCircle, LocateFixed } from "lucide-react";
import TarjetaBarberia, { type DatosTarjeta } from "./TarjetaBarberia";

// Distancia en km entre dos puntos (fórmula del haversine).
function distanciaKm(a: [number, number], b: [number, number]) {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

const ORDEN_ESTADO = { abierta: 0, descanso: 1, cerrada: 2 };
const CUANTAS = 6;

export default function Cercanas({ barberias }: { barberias: DatosTarjeta[] }) {
  const [yo, setYo] = useState<[number, number] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  function usarUbicacion() {
    if (!("geolocation" in navigator)) {
      setAviso("Tu celular no deja ver la ubicación. Busca tu barrio abajo.");
      return;
    }
    setBuscando(true);
    setAviso(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setYo([p.coords.latitude, p.coords.longitude]);
        setBuscando(false);
      },
      () => {
        setBuscando(false);
        setAviso("No pudimos ver tu ubicación. Revisa que esté activada o busca tu barrio abajo.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  const lista = barberias
    .map((b) => ({
      b,
      km: yo && b.latitud !== null && b.longitud !== null ? distanciaKm(yo, [b.latitud, b.longitud]) : undefined,
    }))
    .sort((x, y) =>
      yo
        ? (x.km ?? Infinity) - (y.km ?? Infinity)
        : ORDEN_ESTADO[x.b.estado] - ORDEN_ESTADO[y.b.estado] || (y.b.promedio ?? 0) - (x.b.promedio ?? 0),
    )
    .slice(0, CUANTAS);

  return (
    <div>
      <button
        type="button"
        onClick={usarUbicacion}
        disabled={buscando}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ya py-4 md:w-auto md:px-12 text-base font-bold text-ty shadow-[0_10px_40px_-10px_rgb(198_255_61/0.6)] disabled:opacity-70"
      >
        {buscando ? <LoaderCircle size={20} className="animate-spin" /> : <LocateFixed size={20} />}
        {buscando ? "Buscando tu ubicación…" : yo ? "Actualizar mi ubicación" : "Usar mi ubicación"}
      </button>
      {aviso && <p className="mt-2 text-center text-sm text-amber-300">{aviso}</p>}

      {lista.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-bold tracking-[0.2em] text-zinc-400 uppercase">
            {yo ? "Las más cerca de ti" : "Abiertas ahora y mejor calificadas"}
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {lista.map(({ b, km }) => (
              <TarjetaBarberia key={b.slug} b={b} distancia={km} mostrarBarrio />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
