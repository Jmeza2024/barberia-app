// Página /cita/[codigo]. Los corchetes significan que esa parte de la
// dirección cambia: /cita/abc123 muestra la cita con código "abc123".
import Link from "next/link";
import { CalendarDays, Check, Gift, MessageCircle, Scissors, User, Wallet } from "lucide-react";
import { headers } from "next/headers";
import TarjetaSellos from "@/components/TarjetaSellos";
import { crearClienteServidor } from "@/lib/supabase/server";
import { formatoFechaLarga, formatoHora, formatoPesos } from "@/lib/formato";
import { cancelarCita } from "./acciones";
import { nombreEstado, type EstadoCita } from "@/lib/estados";
import { buscarBarberia, claseAspecto } from "@/lib/barberia";
import { FondoBarberia } from "@/components/MarcaBarberia";
import VolverInicio from "@/components/VolverInicio";
import FormConfirmar from "@/components/FormConfirmar";
import SubirComprobante from "./SubirComprobante";
import CalificarServicio from "./CalificarServicio";
import Estrellas from "@/components/Estrellas";
import { type EstadoAnticipo } from "@/lib/anticipo";
import { direccionSitio } from "@/lib/sitio";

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
  anticipo: number | null;
  anticipo_estado: EstadoAnticipo | null;
  anticipo_vence: string | null;
  anticipo_cuenta: string | null;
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

  // ¿Ya puede calificar el servicio, o ya lo calificó?
  const { data: datosCalificacion } = await supabase.rpc("calificacion_de_cita", { p_codigo: codigo });
  const calificacion = (datosCalificacion as { puede_calificar: boolean; estrellas: number | null }[] | null)?.[0];

  const sePuedeCancelar = cita.estado === "confirmada" && new Date(cita.inicio) > new Date();
  const confirmada = cita.estado === "confirmada";
  // Pago: falta subir la foto (pendiente o rechazada), ya la subió o ya se aprobó.
  const faltaComprobante =
    confirmada && (cita.anticipo_estado === "pendiente" || cita.anticipo_estado === "rechazado");
  // Si ya pagó y cancela con menos de 2 horas, pierde el pago.
  const pierdePago =
    cita.anticipo_estado === "aprobado" &&
    new Date(cita.inicio).getTime() - Date.now() < 2 * 60 * 60 * 1000;

  // Enlace para que el cliente se mande la cita a su propio WhatsApp.
  const enlaceCita = `${direccionSitio(await headers())}/cita/${codigo}`;
  const textoWhatsApp = `Mi cita: ${cita.servicio} con ${cita.estilista}, ${formatoFechaLarga(cita.inicio)} a las ${formatoHora(cita.inicio)}. Ver o cancelar: ${enlaceCita}`;

  return (
    <main className={`${claseAspecto(barberia)} mx-auto max-w-md px-4 py-10`}>
      {barberia && <FondoBarberia barberia={barberia} />}
      {cita.estado === "confirmada" && (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-black">
          <Check size={30} strokeWidth={3} />
        </span>
      )}
      {/* Apenas el barbero termina el corte, lo primero que ve es la calificación. */}
      {calificacion?.puede_calificar && <CalificarServicio codigo={codigo} barbero={cita.estilista} />}
      {calificacion?.estrellas && (
        <p className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-borde bg-tarjeta p-4 text-sm">
          ¡Gracias por calificar! <Estrellas valor={calificacion.estrellas} />
        </p>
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

      {/* Anticipo */}
      {confirmada && cita.anticipo && cita.anticipo_estado && (
        <section className="mt-4 rounded-xl border border-borde bg-tarjeta p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <Wallet size={18} className="text-suave" />
            {cita.anticipo_estado === "aprobado"
              ? `Pago recibido: ${formatoPesos(cita.anticipo)}`
              : cita.anticipo_estado === "por_revisar"
                ? "Recibimos tu comprobante"
                : `Para separar la cita paga ${formatoPesos(cita.anticipo)}`}
          </p>
          {cita.anticipo_estado === "aprobado" && (
            <p className="mt-1 text-suave">
              {cita.anticipo >= cita.precio
                ? "Ya pagaste todo el corte."
                : `En la barbería pagas el resto: ${formatoPesos(cita.precio - cita.anticipo)}.`}
            </p>
          )}
          {cita.anticipo_estado === "por_revisar" && (
            <p className="mt-1 text-suave">La barbería lo está revisando. Tu hora queda separada mientras tanto.</p>
          )}
          {faltaComprobante && (
            <>
              {cita.anticipo_estado === "rechazado" && (
                <p className="mt-2 rounded-lg bg-red-950/60 p-3 text-red-200">
                  La barbería no pudo confirmar tu pago. Revisa el comprobante y envíalo otra vez.
                </p>
              )}
              {cita.anticipo_cuenta && (
                <p className="mt-2">
                  Paga a: <strong>{cita.anticipo_cuenta}</strong>
                </p>
              )}
              <p className="mt-1 text-suave">
                Tienes hasta las {formatoHora(cita.anticipo_vence!)} para subir la foto del comprobante; si no, la
                cita se cancela sola y la hora queda libre.
              </p>
              <SubirComprobante codigo={codigo} />
            </>
          )}
        </section>
      )}

      {confirmada && (
        <a
          href={`https://wa.me/?text=${encodeURIComponent(textoWhatsApp)}`}
          className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-borde bg-tarjeta py-3 text-sm"
        >
          <MessageCircle size={18} />
          Enviarme el enlace por WhatsApp
        </a>
      )}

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
        <Link href="/mis-cortes" className="mt-3 inline-block text-sm underline">
          Ver todos mis cortes
        </Link>
      </section>

      {sePuedeCancelar && (
        // .bind() le pasa el código a la acción cuando se presiona el botón.
        <FormConfirmar
          action={cancelarCita.bind(null, codigo)}
          pregunta={
            pierdePago
              ? "¿Seguro que quieres cancelar? Faltan menos de 2 horas, así que el pago no se devuelve."
              : "¿Seguro que quieres cancelar tu cita?"
          }
          className="mt-6"
        >
          <button className="w-full rounded-xl border border-red-500/70 py-3 font-semibold text-red-400">
            Cancelar cita
          </button>
        </FormConfirmar>
      )}

      <VolverInicio href={`/${cita.barberia}`} className="mt-6" />
    </main>
  );
}
