// Página /[barberia]/cancelar: muestra las próximas citas que se reservaron
// desde este celular para que el cliente las abra y las cancele.
// Antes se buscaban por número de celular, pero así cualquiera que supiera el
// número de otra persona podía cancelarle la cita. Ahora solo se ven las citas
// que este celular recuerda (ver src/lib/misCortes.ts) o el enlace de la cita.
import { notFound } from "next/navigation";
import { buscarBarberia, claseAspecto } from "@/lib/barberia";
import { FondoBarberia } from "@/components/MarcaBarberia";
import VolverInicio from "@/components/VolverInicio";
import { enlaceWhatsApp } from "@/lib/formato";
import CitasDelCelular from "./CitasDelCelular";

export const dynamic = "force-dynamic";

export default async function PaginaCancelar({ params }: { params: Promise<{ barberia: string }> }) {
  const { supabase, barberia } = await buscarBarberia((await params).barberia);
  if (!barberia) notFound();

  const { data: negocio } = await supabase
    .from("negocio")
    .select("telefono_whatsapp")
    .eq("barberia_id", barberia.id)
    .maybeSingle<{ telefono_whatsapp: string | null }>();

  return (
    <main className={`${claseAspecto(barberia)} mx-auto max-w-md px-4 py-6`}>
      <FondoBarberia barberia={barberia} />
      <VolverInicio href={`/${barberia.slug}`} />
      <h1 className="mt-3 text-3xl font-bold uppercase">Cancelar una cita</h1>
      <p className="mt-1 text-sm text-suave">Estas son tus próximas citas reservadas desde este celular.</p>

      <CitasDelCelular slug={barberia.slug} />

      <div className="mt-6 rounded-xl border border-borde bg-tarjeta p-4 text-sm">
        <p className="font-semibold">¿No ves tu cita?</p>
        <p className="mt-1 text-suave">
          Abre el enlace que te salió al reservar. Si lo perdiste o reservaste desde otro celular, escríbele a la
          barbería y ellos la cancelan.
        </p>
        {negocio?.telefono_whatsapp && (
          <a
            href={enlaceWhatsApp(negocio.telefono_whatsapp)}
            className="boton-plata mt-3 block rounded-lg py-2.5 text-center font-semibold"
          >
            Escribir por WhatsApp
          </a>
        )}
      </div>
    </main>
  );
}
