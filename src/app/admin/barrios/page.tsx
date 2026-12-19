// Página /admin/barrios: los barrios del directorio público (/barrios).
// Aquí se crean y se borran. Las barberías se ponen en cada barrio desde
// la lista de Barberías (/admin), con su punto en el mapa.
import { headers } from "next/headers";
import QRCode from "qrcode";
import { Trash2 } from "lucide-react";
import { direccionSitio } from "@/lib/sitio";
import EnlacePrincipal from "./EnlacePrincipal";
import Aviso from "@/components/Aviso";
import BotonConfirmar from "@/components/BotonConfirmar";
import FormConfirmar from "@/components/FormConfirmar";
import { exigirAdmin } from "@/lib/sesion";
import { borrarBarrio, crearBarrio } from "../acciones";

export const dynamic = "force-dynamic";

const estiloCampo = "mt-1 block w-full rounded-lg border border-borde bg-transparent p-2 text-sm";

type Barrio = { id: string; nombre: string; ciudad: string; slug: string };

export default async function PaginaBarrios({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const { supabase } = await exigirAdmin();
  const [{ data: barrios }, { data: barberias }] = await Promise.all([
    supabase.from("barrios").select("id, nombre, ciudad, slug").order("ciudad").order("nombre"),
    supabase.from("barberias").select("barrio_id, latitud, activa"),
  ]);
  const lista = (barrios ?? []) as Barrio[];
  const sitio = direccionSitio(await headers());
  const qr = await QRCode.toDataURL(sitio, { margin: 2, width: 1000, errorCorrectionLevel: "M" });
  const cuantas = (id: string) => (barberias ?? []).filter((b) => b.barrio_id === id && b.activa).length;
  const sinPunto = (id: string) => (barberias ?? []).filter((b) => b.barrio_id === id && b.activa && b.latitud === null).length;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Barrios</h1>
        <p className="text-sm text-suave">
          Para poner una barbería en un barrio, ve a Barberías y abre &quot;Barrio y mapa&quot;.
        </p>
      </div>
      <EnlacePrincipal enlace={sitio} qr={qr} />
      <Aviso texto={aviso} />

      <FormConfirmar
        action={crearBarrio}
        pregunta="¿Seguro que quieres crear este barrio? Se verá en la página pública de barrios."
        className="grid gap-3 rounded-xl border border-borde p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label className="text-sm">
          Barrio
          <input name="nombre" required minLength={2} maxLength={60} placeholder="Laureles" className={estiloCampo} />
        </label>
        <label className="text-sm">
          Ciudad
          <input name="ciudad" required minLength={2} maxLength={60} placeholder="Medellín" className={estiloCampo} />
        </label>
        <button className="boton-plata rounded-xl px-4 py-2.5 font-semibold text-black">Crear barrio</button>
      </FormConfirmar>

      {lista.length === 0 ? (
        <p className="text-sm text-suave">Todavía no hay barrios.</p>
      ) : (
        <ul className="space-y-2">
          {lista.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borde p-3 text-sm">
              <div>
                <p className="font-semibold">
                  {b.nombre} <span className="font-normal text-suave">· {b.ciudad}</span>
                </p>
                <p className="text-xs text-suave">
                  {cuantas(b.id)} barbería(s)
                  {sinPunto(b.id) > 0 && ` · ${sinPunto(b.id)} sin punto en el mapa`} ·{" "}
                  <a href={`/barrios/${b.slug}`} target="_blank" className="underline">
                    ver página
                  </a>
                </p>
              </div>
              <BotonConfirmar
                accion={borrarBarrio.bind(null, b.id)}
                pregunta={`¿Seguro que quieres borrar ${b.nombre}? Sus barberías quedan sin barrio (no se borran).`}
                className="flex items-center gap-1.5 rounded-lg border border-red-500/70 px-3 py-2 text-red-400"
              >
                <Trash2 size={14} />
                Borrar
              </BotonConfirmar>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
