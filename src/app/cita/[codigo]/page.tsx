// Página /cita/[codigo]. Los corchetes significan que esa parte de la
// dirección cambia: /cita/abc123 muestra la cita con código "abc123".
import { CalendarDays, Check, Gift, Scissors, User } from "lucide-react";
import TarjetaSellos from "@/components/TarjetaSellos";
import { crearClienteServidor } from "@/lib/supabase/server";
import { formatoFechaLarga, formatoHora, formatoPesos } from "@/lib/formato";
import { cancelarCita } from "./acciones";
import { nombreEstado, type EstadoCita } from "@/lib/estados";
import { buscarBarberia, claseAspecto } from "@/lib/barberia";
import { FondoBarberia } from "@/components/MarcaBarberia";
import VolverInicio from "@/components/VolverInicio";

export const dynamic = "force-dynamic";

type Cita = {
  servicio: string;
  precio: number;
  estilista: string;
  cliente: string;
  inicio: string;
  fin: string;
  estado: EstadoCita;
  gratis: boolean;
  sellos: number;
  meta: number;
  gratis_disponibles: number;
  barberia: string;
};

export default async function PaginaCita({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc("ver_cita", { p_codigo: codigo });
  const cita = (data as Cita[] | null)?.[0];

  if (!cita) {
    return (
      <main className="publico mx-auto max-w-md px-4 py-10">
        <h1 className="text-2xl font-bold">No encontramos esta cita</h1>
        <VolverInicio className="mt-4" />
      </main>
    );
  }

  // Para mostrar la foto de fondo de la barbería de la cita.
  const { barberia } = await buscarBarberia(cita.barberia);

  const sePuedeCancelar = cita.estado === "confirmada" && new Date(cita.inicio) > new Date();

  return (
    <main className={`${claseAspecto(barberia)} mx-auto max-w-md px-4 py-10`}>
      {barberia && <FondoBarberia barberia={barberia} />}
      {cita.estado === "confirmada" && (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-black">
          <Check size={30} strokeWidth={3} />
        </span>
      )}
      <h1 className="mt-4 text-3xl font-bold uppercase">
        {cita.estado === "confirmada" ? `¡Listo, ${cita.cliente}!` : "Tu cita"}
      </h1>
      <p className="mt-1 text-sm text-suave">Guarda este enlace para ver o cancelar tu cita.</p>

      <div className="mt-6 space-y-2 rounded-xl border border-borde bg-tarjeta p-4">
        <p className="text-xs font-semibold tracking-widest text-suave uppercase">
          {nombreEstado[cita.estado]}
        </p>
        <p className="flex items-center justify-between text-lg font-semibold">
          <span className="flex items-center gap-2">
            <Scissors size={18} className="text-suave" />
            {cita.servicio}
          </span>
          {cita.gratis ? (
            <span className="flex flex-col items-end">
              <span className="text-sm text-suave line-through">{formatoPesos(cita.precio)}</span>
              <span>Gratis</span>
            </span>
          ) : (
            formatoPesos(cita.precio)
          )}
        </p>
        <p className="flex items-center gap-2">
          <User size={18} className="text-suave" />
          con {cita.estilista}
        </p>
        <p className="flex items-center gap-2">
          <CalendarDays size={18} className="text-suave" />
          {formatoFechaLarga(cita.inicio)}, {formatoHora(cita.inicio)}
        </p>
      </div>

      {cita.gratis && cita.estado === "confirmada" && (
        <p className="boton-plata mt-4 flex items-center justify-center gap-2 rounded-xl py-3 font-semibold">
          <Gift size={18} />
          ¡Este corte es gratis por tu tarjeta!
        </p>
      )}

      {/* La tarjeta de cortes del cliente */}
      <section className="mt-6 rounded-xl border border-borde bg-tarjeta p-4">
        <p className="mb-3 text-xs font-semibold tracking-widest text-suave uppercase">Tu tarjeta de cortes</p>
        <TarjetaSellos tarjeta={cita} pequena />
      </section>

      {sePuedeCancelar && (
        // .bind() le pasa el código a la acción cuando se presiona el botón.
        <form action={cancelarCita.bind(null, codigo)} className="mt-6">
          <button className="w-full rounded-xl border border-red-500/70 py-3 font-semibold text-red-400">
            Cancelar cita
          </button>
        </form>
      )}

      <VolverInicio href={`/${cita.barberia}`} className="mt-6" />
    </main>
  );
}
