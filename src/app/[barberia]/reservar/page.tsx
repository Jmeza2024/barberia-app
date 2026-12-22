// Página /[barberia]/reservar. El servidor trae los servicios y los barberos, y se los
// pasa al componente <Reserva>, que corre en el celular y maneja los pasos.
import { notFound } from "next/navigation";
import { aspectoDe, buscarBarberia, claseAspecto } from "@/lib/barberia";
import Reserva from "./Reserva";
import { FondoBarberia } from "@/components/MarcaBarberia";
import VolverInicio from "@/components/VolverInicio";

export const dynamic = "force-dynamic";

export default async function PaginaReservar({ params }: { params: Promise<{ barberia: string }> }) {
  const { supabase, barberia } = await buscarBarberia((await params).barberia);
  if (!barberia) notFound();

  const [servicios, estilistas, relacion, negocio] = await Promise.all([
    supabase
      .from("servicios")
      .select("id, nombre, categoria, precio, duracion_min")
      .eq("barberia_id", barberia.id)
      .eq("activo", true)
      .order("categoria")
      .order("precio"),
    supabase
      .from("estilistas_publicos")
      .select("id, nombre, foto_url")
      .eq("barberia_id", barberia.id)
      .order("nombre"),
    supabase.from("estilista_servicios").select("estilista_id, servicio_id").eq("barberia_id", barberia.id),
    supabase.from("negocio").select("nombre, dias_para_reservar, anticipo_activo, anticipo_valor, anticipo_cuenta").eq("barberia_id", barberia.id).single(),
  ]);

  return (
    <main className={`${claseAspecto(barberia)} mx-auto max-w-md px-4 py-6`}>
      <FondoBarberia barberia={barberia} />
      <VolverInicio href={`/${barberia.slug}`} />
      <h1 className="mt-3 text-3xl font-bold uppercase">Reservar cita</h1>
      <Reserva
        servicios={servicios.data ?? []}
        estilistas={estilistas.data ?? []}
        relacion={relacion.data ?? []}
        diasParaReservar={negocio.data?.dias_para_reservar ?? 14}
        anticipo={negocio.data?.anticipo_activo ? negocio.data.anticipo_valor : null}
        dorado={aspectoDe(barberia).dorado}
        slug={barberia.slug}
        nombreBarberia={negocio.data?.nombre ?? barberia.slug}
      />
    </main>
  );
}
