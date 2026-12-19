// Página /[barberia]/privacidad: la política de tratamiento de datos
// personales de cada barbería (Ley 1581 de 2012 y Decreto 1377 de 2013).
// La barbería es la responsable de los datos de sus clientes; la plataforma
// los guarda por encargo de ella.
import { notFound } from "next/navigation";
import { buscarBarberia, claseAspecto } from "@/lib/barberia";
import { FondoBarberia } from "@/components/MarcaBarberia";
import VolverInicio from "@/components/VolverInicio";
import { enlaceWhatsApp } from "@/lib/formato";
import { CORREO_DATOS, FECHA_POLITICA } from "@/lib/legal";

export const dynamic = "force-dynamic";

export default async function PaginaPrivacidad({ params }: { params: Promise<{ barberia: string }> }) {
  const { supabase, barberia } = await buscarBarberia((await params).barberia);
  if (!barberia) notFound();

  const { data: negocio } = await supabase
    .from("negocio")
    .select("nombre, direccion, telefono_whatsapp")
    .eq("barberia_id", barberia.id)
    .maybeSingle();
  const nombre = negocio?.nombre ?? "La barbería";

  return (
    <main className={`${claseAspecto(barberia)} mx-auto max-w-2xl px-4 py-6 text-sm leading-relaxed`}>
      <FondoBarberia barberia={barberia} />
      <VolverInicio href={`/${barberia.slug}`} />
      <h1 className="mt-4 text-2xl font-bold">Política de tratamiento de datos personales</h1>
      <p className="mt-1 text-suave">Última actualización: {FECHA_POLITICA}</p>

      <Seccion titulo="1. Quién es el responsable">
        <p>
          <strong>{nombre}</strong>
          {negocio?.direccion && <>, ubicada en {negocio.direccion}</>}, es la responsable de los datos que nos
          das al reservar. Usamos una plataforma de reservas que guarda la información por encargo nuestro y solo
          para lo que dice esta política.
        </p>
      </Seccion>

      <Seccion titulo="2. Qué datos recogemos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Tu nombre y tu número de celular.</li>
          <li>Las citas que reservas: servicio, barbero, fecha, hora y la nota que escribas.</li>
          <li>Tu historial de cortes, para la tarjeta de cortes y los premios.</li>
          <li>Si la barbería pide anticipo, la foto del comprobante de pago que subas.</li>
        </ul>
        <p className="mt-2">No pedimos datos sensibles ni datos de niños, niñas o adolescentes.</p>
      </Seccion>

      <Seccion titulo="3. Para qué los usamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Agendar, cambiar o cancelar tus citas.</li>
          <li>Escribirte por WhatsApp para recordarte la cita o avisarte de un cambio.</li>
          <li>Llevar tu tarjeta de cortes y darte los premios que ganes.</li>
          <li>Revisar que el pago del anticipo haya llegado.</li>
          <li>Llevar las cuentas internas de la barbería.</li>
        </ul>
        <p className="mt-2">
          No vendemos ni compartimos tus datos con otras empresas para publicidad.
        </p>
      </Seccion>

      <Seccion titulo="4. Tus derechos">
        <p>Como titular de tus datos puedes, en cualquier momento y sin costo:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Conocer los datos que tenemos de ti.</li>
          <li>Pedir que los actualicemos o corrijamos.</li>
          <li>Pedir que los borremos o retirar tu autorización, si no hay una obligación legal de guardarlos.</li>
          <li>Pedir prueba de la autorización que nos diste.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
        </ul>
      </Seccion>

      <Seccion titulo="5. Cómo hacer una consulta o un reclamo">
        <p>
          Escríbenos
          {negocio?.telefono_whatsapp ? (
            <>
              {" "}
              por{" "}
              <a href={enlaceWhatsApp(negocio.telefono_whatsapp)} className="underline">
                WhatsApp
              </a>
            </>
          ) : (
            " directamente en la barbería"
          )}
          {CORREO_DATOS && (
            <>
              {" "}
              o al correo{" "}
              <a href={`mailto:${CORREO_DATOS}`} className="underline">
                {CORREO_DATOS}
              </a>
            </>
          )}
          , diciendo tu nombre, tu celular y lo que necesitas.
        </p>
        <p className="mt-2">
          Respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles, como dice
          la ley.
        </p>
      </Seccion>

      <Seccion titulo="6. Cuánto tiempo guardamos tus datos">
        <p>
          Mientras seas cliente de la barbería y luego el tiempo que exija la ley para las cuentas del negocio. Las
          fotos de comprobantes se guardan solo mientras sirvan para aclarar el pago.
        </p>
      </Seccion>

      <Seccion titulo="7. Tu autorización">
        <p>
          Al marcar la casilla &quot;Acepto la política de tratamiento de datos&quot; cuando reservas, nos autorizas
          a usar tus datos como dice esta política. Guardamos la fecha en que lo aceptaste.
        </p>
      </Seccion>
    </main>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-base font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}
