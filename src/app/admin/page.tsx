// Página /admin: todas las barberías del sistema. Desde aquí se crean,
// se suspenden (por ejemplo, si no pagan) y se cambia su plan.
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import Aviso from "@/components/Aviso";
import { exigirAdmin } from "@/lib/sesion";
import { cambiarActiva, cambiarClaveDueno, cambiarPlan } from "./acciones";
import CambiarClave from "@/components/CambiarClave";
import Imagenes from "./Imagenes";
import Mensualidad from "./Mensualidad";
import Ubicacion from "./Ubicacion";
import LogoBarberia from "@/components/turnosya/LogoBarberia";
import EnlaceCitas from "./EnlaceCitas";
import { headers } from "next/headers";
import { direccionSitio } from "@/lib/sitio";
import QRCode from "qrcode";
import FormConfirmar from "@/components/FormConfirmar";

type Fila = {
  id: string;
  slug: string;
  nombre: string | null;
  plan: "estandar" | "personalizado";
  activa: boolean;
  creada_en: string;
  dueno: string | null;
  correo_dueno: string | null;
  barberos: number;
  citas_mes: number;
};

export default async function PaginaAdmin({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const { supabase } = await exigirAdmin();
  const { data } = await supabase.rpc("listar_barberias");
  const barberias = (data ?? []) as Fila[];
  // El logo, la foto y la mensualidad de cada una (el administrador puede leer todas).
  type Extra = {
    logo_url: string | null;
    fondo_url: string | null;
    precio_mensual: number;
    pagado_hasta: string | null;
    cobro_desde: string | null;
    barrio_id: string | null;
    latitud: number | null;
    longitud: number | null;
  };
  const [{ data: extras }, { data: barrios }] = await Promise.all([
    supabase
      .from("barberias")
      .select("id, logo_url, fondo_url, precio_mensual, pagado_hasta, cobro_desde, barrio_id, latitud, longitud"),
    supabase.from("barrios").select("id, nombre, ciudad").order("ciudad").order("nombre"),
  ]);
  const marcaDe = new Map((extras ?? []).map((m) => [m.id as string, m as Extra]));
  const sitio = direccionSitio(await headers());
  // El QR de cada barbería, en imagen grande para descargar.
  const qrs = await Promise.all(
    barberias.map((b) =>
      QRCode.toDataURL(`${sitio}/${b.slug}`, { margin: 2, width: 1000, errorCorrectionLevel: "M" }),
    ),
  );
  const qrDe = new Map(barberias.map((b, i) => [b.id, qrs[i]]));
  const activas = barberias.filter((b) => b.activa).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Barberías</h1>
          <p className="text-sm text-suave">
            {activas} activa(s) de {barberias.length}
          </p>
        </div>
        <Link href="/admin/nueva" className="boton-plata flex items-center gap-2 rounded-xl px-4 py-3 font-semibold text-ty">
          <Plus size={18} />
          Nueva barbería
        </Link>
      </div>
      <Aviso texto={aviso} />

      <ul className="space-y-3">
        {barberias.map((b) => (
          <li
            key={b.id}
            className={`rounded-xl border-2 p-4 text-sm ${b.activa ? "border-white/70 bg-black/30" : "border-red-500/60 bg-red-950/20"}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <LogoBarberia
                  logo={marcaDe.get(b.id)?.logo_url ?? null}
                  nombre={b.nombre ?? b.slug}
                />
                <div>
                  <p className="text-base font-semibold">{b.nombre ?? b.slug}</p>
                  <a href={`/${b.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-suave underline">
                    /{b.slug}
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${b.activa ? "bg-emerald-950/60 text-emerald-200" : "bg-red-950/60 text-red-200"}`}
              >
                {b.activa ? "Activa" : "Suspendida"}
              </span>
            </div>
            <p className="mt-2 text-suave">
              Dueño: {b.dueno ?? "sin dueño"}
              {b.correo_dueno ? ` · ${b.correo_dueno}` : ""}
            </p>
            <p className="text-suave">
              {b.barberos} barbero(s) · {b.citas_mes} cita(s) en los últimos 30 días
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <FormConfirmar
                action={cambiarPlan.bind(null, b.id, b.plan === "estandar" ? "personalizado" : "estandar")}
                pregunta={`¿Seguro que quieres pasar ${b.nombre ?? b.slug} al plan ${b.plan === "estandar" ? "personalizado" : "estándar"}?`}
              >
                <button className="rounded-lg border border-borde px-3 py-2">
                  Plan: {b.plan === "estandar" ? "Estándar" : "Personalizado"} (cambiar)
                </button>
              </FormConfirmar>
              <FormConfirmar
                action={cambiarActiva.bind(null, b.id, !b.activa)}
                pregunta={
                  b.activa
                    ? `¿Seguro que quieres suspender ${b.nombre ?? b.slug}? No podrán reservar ni usar el panel.`
                    : `¿Seguro que quieres activar otra vez ${b.nombre ?? b.slug}?`
                }
              >
                <button
                  className={`rounded-lg border px-3 py-2 ${b.activa ? "border-red-500/70 text-red-400" : "border-emerald-500/70 text-emerald-300"}`}
                >
                  {b.activa ? "Suspender" : "Activar otra vez"}
                </button>
              </FormConfirmar>
            </div>
            {b.correo_dueno && (
              <CambiarClave action={cambiarClaveDueno.bind(null, b.id)} nombre={b.dueno ?? "el dueño"} />
            )}
            <EnlaceCitas slug={b.slug} sitio={sitio} qr={qrDe.get(b.id) ?? ""} />
            <Mensualidad
              id={b.id}
              precio={marcaDe.get(b.id)?.precio_mensual ?? 0}
              pagadoHasta={marcaDe.get(b.id)?.pagado_hasta ?? null}
              cobroDesde={marcaDe.get(b.id)?.cobro_desde ?? null}
            />
            <Ubicacion
              id={b.id}
              nombre={b.nombre ?? b.slug}
              barrioId={marcaDe.get(b.id)?.barrio_id ?? null}
              latitud={marcaDe.get(b.id)?.latitud ?? null}
              longitud={marcaDe.get(b.id)?.longitud ?? null}
              barrios={barrios ?? []}
            />
            <Imagenes
              id={b.id}
              logo={marcaDe.get(b.id)?.logo_url ?? null}
              fondo={marcaDe.get(b.id)?.fondo_url ?? null}
              personalizado={b.plan === "personalizado"}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
