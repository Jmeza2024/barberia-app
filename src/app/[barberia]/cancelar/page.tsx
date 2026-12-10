// Página /[barberia]/cancelar: el cliente escribe su celular y ve sus
// próximas citas para cancelarlas, aunque haya perdido el enlace de la cita.
import Link from "next/link";
import { CalendarDays, Scissors, User } from "lucide-react";
import { notFound } from "next/navigation";
import { buscarBarberia, claseAspecto } from "@/lib/barberia";
import { FondoBarberia } from "@/components/MarcaBarberia";
import VolverInicio from "@/components/VolverInicio";
import FormConfirmar from "@/components/FormConfirmar";
import { formatoFechaLarga, formatoHora } from "@/lib/formato";
import { cancelarDesdeLista } from "./acciones";

export const dynamic = "force-dynamic";

type MiCita = { codigo: string; servicio: string; estilista: string; inicio: string };

export default async function PaginaCancelar({
  params,
  searchParams,
}: {
  params: Promise<{ barberia: string }>;
  searchParams: Promise<{ tel?: string; aviso?: string }>;
}) {
  const { tel, aviso } = await searchParams;
  const { supabase, barberia } = await buscarBarberia((await params).barberia);
  if (!barberia) notFound();

  const { data } = tel
    ? await supabase.rpc("mis_citas", { p_barberia: barberia.id, p_telefono: tel })
    : { data: null };
  const citas = (data as MiCita[] | null) ?? [];

  return (
    <main className={`${claseAspecto(barberia)} mx-auto max-w-md px-4 py-6`}>
      <FondoBarberia barberia={barberia} />
      <VolverInicio href={`/${barberia.slug}`} />
      <h1 className="mt-3 text-3xl font-bold uppercase">Cancelar una cita</h1>
      <p className="mt-1 text-sm text-suave">Escribe el celular con el que reservaste y te mostramos tus próximas citas.</p>

      <form className="mt-4 flex gap-2">
        <input
          name="tel"
          type="tel"
          inputMode="tel"
          required
          defaultValue={tel}
          placeholder="Tu celular"
          className="flex-1 rounded-lg border border-borde bg-transparent p-3"
        />
        <button className="boton-plata rounded-lg px-4 font-semibold">Buscar</button>
      </form>

      {aviso && <p className="mt-4 rounded-xl border border-borde bg-tarjeta p-3 text-sm">{aviso}</p>}

      {tel && citas.length === 0 && (
        <p className="mt-6 rounded-xl border border-borde bg-tarjeta p-4 text-sm">
          No tienes citas próximas con ese número.
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {citas.map((cita) => (
          <li key={cita.codigo} className="rounded-xl border border-borde bg-tarjeta p-4 text-sm">
            <Link href={`/cita/${cita.codigo}`} className="block space-y-1">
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
                {formatoFechaLarga(cita.inicio)}, {formatoHora(cita.inicio)}
              </p>
            </Link>
            <FormConfirmar
              action={cancelarDesdeLista.bind(null, barberia.slug, tel ?? "", cita.codigo)}
              pregunta={`¿Seguro que quieres cancelar tu cita del ${formatoFechaLarga(cita.inicio)} a las ${formatoHora(cita.inicio)}? Si pagaste anticipo y faltan menos de 2 horas, no se devuelve.`}
              className="mt-3"
            >
              <button className="w-full rounded-xl border border-red-500/70 py-2.5 font-semibold text-red-400">
                Cancelar esta cita
              </button>
            </FormConfirmar>
          </li>
        ))}
      </ul>
    </main>
  );
}
