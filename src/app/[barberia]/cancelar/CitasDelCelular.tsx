"use client";
// Las próximas citas de esta barbería que este celular recuerda. Cada una abre
// la página de la cita, donde está el botón para cancelarla.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Scissors, User } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { citasGuardadas } from "@/lib/misCortes";
import { formatoFechaLarga, formatoHora } from "@/lib/formato";

type Cita = { codigo: string; servicio: string; estilista: string; inicio: string };

export default function CitasDelCelular({ slug }: { slug: string }) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [citas, setCitas] = useState<Cita[] | null>(null);

  useEffect(() => {
    let cancelado = false;
    const deEstaBarberia = citasGuardadas().filter((c) => c.slug === slug);
    Promise.all(
      deEstaBarberia.map(async (c) => {
        const { data } = await supabase.rpc("ver_cita", { p_codigo: c.codigo });
        const d = (data as { servicio: string; estilista: string; inicio: string; estado: string }[] | null)?.[0];
        return d && d.estado === "confirmada" && Date.parse(d.inicio) > Date.now()
          ? { codigo: c.codigo, servicio: d.servicio, estilista: d.estilista, inicio: d.inicio }
          : null;
      }),
    ).then((r) => {
      if (cancelado) return;
      const proximas = r.filter((c): c is Cita => c !== null);
      setCitas(proximas.sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio)));
    });
    return () => {
      cancelado = true;
    };
  }, [supabase, slug]);

  if (citas === null) {
    return <div className="mt-6 h-24 animate-pulse rounded-xl bg-tarjeta" />;
  }

  if (citas.length === 0) {
    return (
      <p className="mt-6 rounded-xl border border-borde bg-tarjeta p-4 text-sm">
        Este celular no tiene citas próximas en esta barbería.
      </p>
    );
  }

  return (
    <ul className="mt-6 space-y-3">
      {citas.map((cita) => (
        <li key={cita.codigo}>
          <Link
            href={`/cita/${cita.codigo}`}
            className="block space-y-1 rounded-xl border border-borde bg-tarjeta p-4 text-sm"
          >
            <p className="flex items-center gap-2 font-semibold">
              <Scissors size={16} className="text-suave" />
              {cita.servicio}
            </p>
            <p className="flex items-center gap-2">
              <User size={16} className="text-suave" />
              con {cita.estilista}
            </p>
            <p className="flex items-center gap-2">
              <CalendarDays size={16} className="text-suave" />
              <span className="inline-block first-letter:uppercase">
                {formatoFechaLarga(cita.inicio)}, {formatoHora(cita.inicio)}
              </span>
            </p>
            <p className="pt-2 font-semibold text-red-400">Ver y cancelar →</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
