"use client";
// El buscador de barrios: el cliente escribe su barrio y la lista se filtra.
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";

export type Barrio = { slug: string; nombre: string; ciudad: string; barberias: number };

// "Medellín" -> "medellin": sin tildes ni mayúsculas, para buscar fácil.
function limpio(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export default function BuscadorBarrios({ barrios }: { barrios: Barrio[] }) {
  const [busqueda, setBusqueda] = useState("");
  const q = limpio(busqueda);
  const encontrados = barrios.filter((b) => !q || limpio(`${b.nombre} ${b.ciudad}`).includes(q));
  const ciudades = [...new Set(encontrados.map((b) => b.ciudad))];

  return (
    <div>
      <label className="relative block md:max-w-md">
        <span className="sr-only">Busca tu barrio</span>
        <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Escribe tu barrio o ciudad"
          className="w-full rounded-2xl border border-white/5 bg-ty-sub py-4 pr-3 pl-11 text-base outline-none placeholder:text-zinc-500 focus:border-ya/60"
        />
      </label>

      {encontrados.length === 0 ? (
        <p className="mt-6 text-center text-sm text-zinc-400">
          No encontramos &quot;{busqueda}&quot;. Prueba con otro nombre.
        </p>
      ) : (
        ciudades.map((ciudad) => (
          <section key={ciudad} className="mt-5">
            <h3 className="mb-2 text-xs font-bold tracking-[0.2em] text-zinc-500 uppercase">{ciudad}</h3>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {encontrados
                .filter((b) => b.ciudad === ciudad)
                .map((b) => (
                  <li key={b.slug}>
                    <Link
                      href={`/barrios/${b.slug}`}
                      className="flex items-center justify-between rounded-2xl border border-white/5 bg-ty-tarjeta px-4 py-3.5 hover:border-ya/50"
                    >
                      <span>
                        <span className="block font-semibold">{b.nombre}</span>
                        <span className="text-xs text-zinc-400">
                          {b.barberias === 0
                            ? "Pronto habrá barberías"
                            : b.barberias === 1
                              ? "1 barbería"
                              : `${b.barberias} barberías`}
                        </span>
                      </span>
                      <ChevronRight size={18} className="text-ya" />
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
