"use client";
// "Mis cortes": las citas que se reservaron desde este celular, en todas las
// barberías, y cuántos sellos lleva en cada tarjeta. Sin cuenta ni contraseña:
// el celular recuerda los códigos de sus citas (src/lib/misCortes.ts).

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Gift, Scissors } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { citasGuardadas, olvidarTodo, type CitaGuardada } from "@/lib/misCortes";
import { formatoFechaLarga, formatoHora } from "@/lib/formato";
import MarcaTurnosYa from "@/components/turnosya/Marca";

type Detalle = {
  servicio: string;
  estilista: string;
  inicio: string;
  estado: string;
  sellos: number;
  meta: number;
  gratis_disponibles: number;
  barberia: string;
};
type Fila = CitaGuardada & { detalle: Detalle | null };

const NOMBRE_ESTADO: Record<string, string> = {
  confirmada: "Confirmada",
  atendida: "Atendida",
  cancelada: "Cancelada",
  no_vino: "No asistió",
};

export default function MisCortes() {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [filas, setFilas] = useState<Fila[] | null>(null);

  useEffect(() => {
    let cancelado = false;
    const guardadas = citasGuardadas();
    Promise.all(
      guardadas.map(async (c) => {
        const { data } = await supabase.rpc("ver_cita", { p_codigo: c.codigo });
        return { ...c, detalle: ((data as Detalle[] | null)?.[0] ?? null) } as Fila;
      }),
    ).then((r) => {
      if (!cancelado) setFilas(r);
    });
    return () => {
      cancelado = true;
    };
  }, [supabase]);

  const ahora = Date.now();
  const proximas = (filas ?? [])
    .filter((f) => f.detalle && f.detalle.estado === "confirmada" && Date.parse(f.detalle.inicio) > ahora)
    .sort((a, b) => Date.parse(a.detalle!.inicio) - Date.parse(b.detalle!.inicio));
  const pasadas = (filas ?? []).filter((f) => f.detalle && !proximas.includes(f));

  // Una tarjeta por barbería, con los datos de su cita más reciente.
  const tarjetas = new Map<string, Fila>();
  for (const f of filas ?? []) {
    if (!f.detalle) continue;
    const otra = tarjetas.get(f.slug);
    if (!otra || Date.parse(f.detalle.inicio) > Date.parse(otra.detalle!.inicio)) tarjetas.set(f.slug, f);
  }

  function olvidar() {
    if (!confirm("¿Seguro que quieres que este celular olvide tus datos y tus citas? Tus citas siguen en la barbería.")) return;
    olvidarTodo();
    setFilas([]);
  }

  return (
    <main className="min-h-dvh bg-ty text-white">
      <div className="mx-auto max-w-md px-4 py-6 md:max-w-xl md:py-10">
        <Link href="/" aria-label="Inicio">
          <MarcaTurnosYa tamano="text-xl" icono="h-7 w-7" />
        </Link>
        <h1 className="mt-6 font-marca text-4xl uppercase">
          Mis <span className="text-ya">cortes</span>
        </h1>
        <p className="mt-1 text-sm text-white/60">Tus citas y tus sellos, guardados en este celular.</p>

        {filas === null ? (
          <div className="mt-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-ty-tarjeta" />
            ))}
          </div>
        ) : filas.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-ty-tarjeta p-6 text-center">
            <Scissors className="mx-auto h-8 w-8 text-ya" />
            <p className="mt-3 font-semibold">Aún no hay cortes en este celular</p>
            <p className="mt-1 text-sm text-white/60">Cuando reserves, tu cita y tus sellos aparecen aquí solos.</p>
            <Link href="/" className="mt-4 inline-block rounded-xl bg-ya px-5 py-3 font-marca text-lg text-ty">
              BUSCAR BARBERÍA
            </Link>
          </div>
        ) : (
          <>
            <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-white/50">Próximas</h2>
            {proximas.length === 0 ? (
              <p className="mt-2 text-sm text-white/60">No tienes citas pendientes.</p>
            ) : (
              <div className="mt-2 space-y-3">
                {proximas.map((f) => (
                  <Link
                    key={f.codigo}
                    href={`/cita/${f.codigo}`}
                    className="flex items-center gap-3 rounded-2xl border border-ya/40 bg-ty-tarjeta p-4"
                  >
                    <CalendarClock className="h-8 w-8 shrink-0 text-ya" />
                    <div className="min-w-0">
                      <p className="font-semibold">{f.barberia}</p>
                      <p className="text-sm text-white/80 first-letter:uppercase">
                        {formatoFechaLarga(f.detalle!.inicio)}, {formatoHora(f.detalle!.inicio)}
                      </p>
                      <p className="truncate text-xs text-white/50">
                        {f.detalle!.servicio} con {f.detalle!.estilista}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-white/50">Mis tarjetas</h2>
            <div className="mt-2 space-y-3">
              {[...tarjetas.values()].map((f) => {
                const d = f.detalle!;
                return (
                  <div key={f.slug} className="rounded-2xl border border-white/10 bg-ty-tarjeta p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{f.barberia}</p>
                      <p className="text-sm text-white/60">
                        {d.sellos}/{d.meta}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Array.from({ length: d.meta }, (_, i) => (
                        <span
                          key={i}
                          className={`grid h-7 w-7 place-items-center rounded-full border ${
                            i < d.sellos ? "border-ya bg-ya text-ty" : "border-white/20"
                          }`}
                        >
                          {i < d.sellos && <Scissors className="h-3.5 w-3.5" />}
                        </span>
                      ))}
                    </div>
                    {d.gratis_disponibles > 0 && (
                      <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-ya">
                        <Gift className="h-4 w-4" /> Tienes {d.gratis_disponibles} corte
                        {d.gratis_disponibles > 1 ? "s" : ""} gratis
                      </p>
                    )}
                    <Link
                      href={`/${f.slug}/reservar`}
                      className="mt-3 inline-block rounded-xl bg-ya px-4 py-2 font-marca text-ty"
                    >
                      RESERVAR AQUÍ
                    </Link>
                  </div>
                );
              })}
            </div>

            {pasadas.length > 0 && (
              <>
                <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-white/50">Historial</h2>
                <ul className="mt-2 divide-y divide-white/10 rounded-2xl border border-white/10 bg-ty-tarjeta">
                  {pasadas
                    .sort((a, b) => Date.parse(b.detalle!.inicio) - Date.parse(a.detalle!.inicio))
                    .map((f) => (
                      <li key={f.codigo}>
                        <Link href={`/cita/${f.codigo}`} className="flex items-center justify-between gap-3 p-3 text-sm">
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{f.detalle!.servicio} · {f.barberia}</span>
                            <span className="block text-white/50 first-letter:uppercase">{formatoFechaLarga(f.detalle!.inicio)}</span>
                          </span>
                          <span className="shrink-0 text-xs text-white/60">
                            {NOMBRE_ESTADO[f.detalle!.estado] ?? f.detalle!.estado}
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </>
            )}

            <button onClick={olvidar} className="mt-10 text-xs text-white/40 underline">
              Olvidar mis datos en este celular
            </button>
          </>
        )}
      </div>
    </main>
  );
}
