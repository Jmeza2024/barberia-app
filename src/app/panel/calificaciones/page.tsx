// Página /panel/calificaciones: lo que los clientes opinan del servicio.
// El dueño ve todas y puede ocultar un comentario ofensivo (las estrellas
// siguen contando); el barbero ve las suyas.
import Link from "next/link";
import BotonConfirmar from "@/components/BotonConfirmar";
import Estrellas from "@/components/Estrellas";
import { obtenerPerfil } from "@/lib/sesion";
import { formatoFechaLarga } from "@/lib/formato";
import { ocultarCalificacion } from "./acciones";

type Calificacion = {
  id: string;
  estrellas: number;
  comentario: string | null;
  creado_en: string;
  oculta: boolean;
  cita_id: string;
  estilistas: { nombre: string } | null;
  citas: { clientes: { nombre: string } | null } | null;
};

export default async function PaginaCalificaciones({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { supabase, perfil } = await obtenerPerfil();
  const esDueno = perfil?.rol === "dueno";
  const { error } = await searchParams;

  const { data } = await supabase
    .from("calificaciones")
    .select("id, estrellas, comentario, creado_en, oculta, cita_id, estilistas(nombre), citas(clientes(nombre))")
    .order("creado_en", { ascending: false })
    .limit(100)
    .returns<Calificacion[]>();
  const lista = data ?? [];

  // Promedio por barbero (las ocultas también cuentan: solo se oculta el comentario).
  const porBarbero = new Map<string, { suma: number; cantidad: number }>();
  for (const c of lista) {
    const nombre = c.estilistas?.nombre ?? "";
    const actual = porBarbero.get(nombre) ?? { suma: 0, cantidad: 0 };
    porBarbero.set(nombre, { suma: actual.suma + c.estrellas, cantidad: actual.cantidad + 1 });
  }

  return (
    <section className="max-w-2xl">
      <h1 className="text-2xl font-bold">Calificaciones</h1>
      <p className="mt-1 text-sm text-suave">
        Solo califican los clientes que fueron: la cita tiene que estar marcada como Atendida.
      </p>
      {error && <p className="mt-4 rounded-xl bg-red-950/60 p-4 text-sm text-red-200">{error}</p>}

      {porBarbero.size > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[...porBarbero].map(([nombre, { suma, cantidad }]) => (
            <li key={nombre} className="rounded-xl border border-borde p-3">
              <p className="text-sm font-semibold">{nombre}</p>
              <p className="flex items-center gap-1 text-sm">
                <Estrellas valor={suma / cantidad} tamano={14} />
                {(suma / cantidad).toFixed(1)}
              </p>
              <p className="text-xs text-suave">{cantidad} calificación(es)</p>
            </li>
          ))}
        </ul>
      )}

      {lista.length === 0 ? (
        <p className="mt-6 text-sm text-suave">
          Todavía no hay calificaciones. Cuando marques una cita como Atendida, toca &quot;Pedir calificación por
          WhatsApp&quot;.
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {lista.map((c) => (
            <li
              key={c.id}
              className="rounded-xl border border-borde bg-tarjeta p-4 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <Estrellas valor={c.estrellas} />
                <span className="text-xs text-suave">{formatoFechaLarga(c.creado_en)}</span>
              </div>
              {c.comentario && (
                <p className={`mt-2 ${c.oculta ? "text-suave line-through" : ""}`}>&quot;{c.comentario}&quot;</p>
              )}
              <p className="mt-1 text-xs text-suave">
                {c.citas?.clientes?.nombre} · con {c.estilistas?.nombre} ·{" "}
                <Link href={`/panel/cita/${c.cita_id}`} className="underline">
                  ver cita
                </Link>
                {c.oculta && " · Comentario oculto"}
              </p>
              {esDueno && c.comentario && (
                <div className="mt-2">
                  <BotonConfirmar
                    accion={ocultarCalificacion.bind(null, c.id, !c.oculta)}
                    pregunta={
                      c.oculta
                        ? "¿Seguro que quieres volver a mostrar este comentario en tu página?"
                        : "¿Seguro que quieres ocultar este comentario de tu página? Las estrellas siguen contando en el promedio."
                    }
                    className="text-xs underline"
                  >
                    {c.oculta ? "Volver a mostrar" : "Ocultar comentario"}
                  </BotonConfirmar>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
