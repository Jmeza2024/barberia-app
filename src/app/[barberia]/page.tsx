// Página de inicio de cada barbería (/navia, /el-corte...). Es un "componente de servidor": se ejecuta en el
// servidor, pide los datos a Supabase y envía el HTML ya listo al celular.
import Link from "next/link";
import Estrellas from "@/components/Estrellas";
import { notFound } from "next/navigation";
import { aspectoDe, buscarBarberia, claseAspecto } from "@/lib/barberia";
import { CalendarPlus, CalendarX, ChevronDown, Clock, Gift, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import Mapa from "@/components/Mapa";
import Adorno from "@/components/Adorno";
import IconoServicio from "@/components/IconoServicio";
import { enlaceComoLlegar, enlaceLlamar, enlaceWhatsApp, formatoHoraSola, formatoPesos } from "@/lib/formato";
import { FondoBarberia, PortadaBarberia } from "@/components/MarcaBarberia";
import { PRODUCTOS_ACTIVOS } from "@/lib/funciones";

// Le dice a Next.js que vuelva a pedir los datos en cada visita,
// para que un cambio de precio se vea de inmediato.
export const dynamic = "force-dynamic";

type Producto = { id: string; nombre: string; precio: number; agotado: boolean };

type Servicio = {
  id: string;
  nombre: string;
  categoria: string;
  precio: number;
  duracion_min: number;
};

export default async function Inicio({ params }: { params: Promise<{ barberia: string }> }) {
  const { supabase, barberia } = await buscarBarberia((await params).barberia);
  if (!barberia) notFound();

  const [
    { data: negocio },
    { data: servicios, error },
    { data: productos },
    { data: equipo },
    { data: resumen },
    { data: resenas },
  ] = await Promise.all([
    supabase
      .from("negocio")
      .select("nombre, direccion, telefono_whatsapp, hora_apertura, hora_cierre, cortes_para_premio")
      .eq("barberia_id", barberia.id)
      .single(),
    supabase
      .from("servicios")
      .select("id, nombre, categoria, precio, duracion_min")
      .eq("barberia_id", barberia.id)
      .eq("activo", true)
      .order("categoria")
      .order("precio"),
    // Solo nombre, precio y si está agotado: el costo y las unidades no salen.
    PRODUCTOS_ACTIVOS
      ? supabase.rpc("productos_a_la_venta", { p_barberia: barberia.id })
      : Promise.resolve({ data: [] }),
    // El equipo: nombre y foto de cada barbero.
    supabase.from("estilistas_publicos").select("id, nombre, foto_url").eq("barberia_id", barberia.id).order("nombre"),
    // Calificaciones: el promedio de la barbería y de cada barbero, y las últimas reseñas.
    supabase.rpc("resumen_calificaciones", { p_barberia: barberia.id }),
    supabase.rpc("ultimas_resenas", { p_barberia: barberia.id, p_cuantas: 5 }),
  ]);

  type Promedio = { estilista_id: string | null; promedio: number; cantidad: number };
  const promedios = ((resumen as Promedio[] | null) ?? []).filter((r) => Number(r.cantidad) > 0);
  const total = promedios.find((r) => r.estilista_id === null);
  const promedioDe = (id: string) => promedios.find((r) => r.estilista_id === id);
  type Resena = { estrellas: number; comentario: string; cliente: string; barbero: string; creado_en: string };
  const ultimas = (resenas as Resena[] | null) ?? [];

  // Agrupa los servicios por categoría: { Cortes: [...], Barba: [...] }
  const porCategoria = new Map<string, Servicio[]>();
  for (const servicio of (servicios as Servicio[] | null) ?? []) {
    const lista = porCategoria.get(servicio.categoria) ?? [];
    porCategoria.set(servicio.categoria, [...lista, servicio]);
  }

  // Plan estándar: cada servicio lleva su dibujo en un recuadro dorado.
  const { dorado } = aspectoDe(barberia);

  // Cómo llegar: con el punto del mapa si lo tiene; si no, con la dirección.
  const llegar = enlaceComoLlegar({ ...barberia, direccion: negocio?.direccion });
  const contactos = [negocio?.telefono_whatsapp, negocio?.telefono_whatsapp, llegar].filter(Boolean);
  const tienePunto = barberia.latitud != null && barberia.longitud != null;

  const estiloAccion =
    "flex items-center justify-center gap-2 rounded-xl border border-zinc-600/60 bg-black/30 py-3 text-sm backdrop-blur";

  return (
    <main className={`${claseAspecto(barberia)} pb-12`}>
      <FondoBarberia barberia={barberia} />
      {/* Portada: ocupa casi toda la pantalla, con rayos de luz de fondo */}
      <header className="relative overflow-hidden">
        {/* Los rayos de luz solo sin foto de fondo: encima de la foto se ven como rayas. */}
        {!dorado && <div className="rayos absolute inset-0" aria-hidden />}
        <div className="relative mx-auto flex min-h-[82svh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
          <PortadaBarberia barberia={barberia} nombre={negocio?.nombre ?? barberia.slug} />
          {negocio && (
            <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-suave">
              <Clock size={14} />
              Abierto de {formatoHoraSola(negocio.hora_apertura)} a {formatoHoraSola(negocio.hora_cierre)}
            </p>
          )}
          {total && (
            <p className="mt-2 flex items-center justify-center gap-2 text-sm">
              <Estrellas valor={Number(total.promedio)} />
              <span className="font-semibold">{Number(total.promedio).toFixed(1)}</span>
              <span className="text-suave">({total.cantidad} calificaciones)</span>
            </p>
          )}

          <Link
            href={`/${barberia.slug}/reservar`}
            className="boton-plata mt-10 flex w-full items-center justify-center gap-2 rounded-xl py-4 font-semibold tracking-wide uppercase"
          >
            <CalendarPlus size={20} />
            Reservar cita
          </Link>

          {/* Contacto: solo aparecen los botones con datos */}
          {contactos.length > 0 && (
            <div className={`mt-3 grid w-full gap-2 ${contactos.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              {negocio?.telefono_whatsapp && (
                <a href={enlaceWhatsApp(negocio.telefono_whatsapp)} className={estiloAccion}>
                  <MessageCircle size={18} />
                  WhatsApp
                </a>
              )}
              {negocio?.telefono_whatsapp && (
                <a href={enlaceLlamar(negocio.telefono_whatsapp)} className={estiloAccion}>
                  <Phone size={18} />
                  Llamar
                </a>
              )}
              {llegar && (
                <a href={llegar} target="_blank" rel="noopener" className={estiloAccion}>
                  <MapPin size={18} />
                  Cómo llegar
                </a>
              )}
            </div>
          )}

          <Link href={`/${barberia.slug}/tarjeta`} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-600/60 bg-black/30 py-3 text-sm backdrop-blur">
            <Gift size={18} />
            Mi tarjeta de cortes
          </Link>

          <Link href={`/${barberia.slug}/cancelar`} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-600/60 bg-black/30 py-3 text-sm backdrop-blur">
            <CalendarX size={18} />
            ¿Quieres cancelar una cita?
          </Link>

          <ChevronDown size={22} className="mt-10 animate-bounce text-suave" aria-hidden />
        </div>
      </header>

      <div className="mx-auto max-w-md px-4">
        {error && (
          <p className="mb-6 rounded-lg bg-red-950/60 p-4 text-sm text-red-200">
            No se pudo conectar con la base de datos. Revisa tu archivo
            .env.local. Detalle: {error.message}
          </p>
        )}

        {/* Servicios: como la carta de precios colgada en la pared */}
        <section className="rounded-2xl border border-borde bg-tarjeta px-5 py-8">
          <Adorno />
          <h2 className="texto-plata mt-3 text-center text-3xl font-bold tracking-[0.12em] uppercase">
            Servicios
          </h2>
          {[...porCategoria.entries()].map(([categoria, lista]) => (
            <div key={categoria} className="mt-8">
              {/* En el plan estándar cada servicio ya tiene su dibujo, así que no hace falta el título. */}
              {!dorado && (
                <p className="mb-4 text-center text-[11px] font-semibold tracking-[0.35em] text-suave uppercase">
                  {categoria}
                </p>
              )}
              <ul className="space-y-4">
                {lista.map((servicio) => (
                  <li key={servicio.id} className="flex items-center gap-3">
                    {dorado && <IconoServicio nombre={servicio.nombre} categoria={categoria} />}
                    <div className="min-w-0 flex-1">
                      {/* Nombre ........ precio, con puntitos en el medio */}
                      <div className="flex items-baseline gap-2">
                        <p className="font-medium">{servicio.nombre}</p>
                        <span className="flex-1 border-b border-dotted border-zinc-600" />
                        <p className="font-semibold">{formatoPesos(servicio.precio)}</p>
                      </div>
                      <p className="text-xs text-suave">{servicio.duracion_min} min</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Productos a la venta: solo aparece si el dueño tiene alguno activo */}
        {(productos as Producto[] | null)?.length ? (
          <section className="mt-6 rounded-2xl border border-borde bg-tarjeta px-5 py-8">
            <Adorno />
            <h2 className="texto-plata mt-3 text-center text-3xl font-bold tracking-[0.12em] uppercase">
              Productos
            </h2>
            <ul className="mt-8 space-y-4">
              {(productos as Producto[]).map((producto) => (
                <li key={producto.id}>
                  <div className="flex items-baseline gap-2">
                    <p className={`font-medium ${producto.agotado ? "text-suave" : ""}`}>{producto.nombre}</p>
                    <span className="flex-1 border-b border-dotted border-zinc-600" />
                    <p className={`font-semibold ${producto.agotado ? "text-suave" : ""}`}>
                      {formatoPesos(producto.precio)}
                    </p>
                  </div>
                  {producto.agotado && <p className="text-xs text-suave">Agotado</p>}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-center text-xs text-suave">Pídelos en la barbería</p>
          </section>
        ) : null}

        {/* El equipo: la foto (o la inicial) y el nombre de cada barbero */}
        {!!equipo?.length && (
          <section className="mt-6 rounded-2xl border border-borde bg-tarjeta px-5 py-8">
            <Adorno />
            <h2 className="texto-plata mt-3 text-center text-3xl font-bold tracking-[0.12em] uppercase">
              Nuestro equipo
            </h2>
            <ul className="mt-8 flex flex-wrap justify-center gap-y-5">
              {equipo.map((barbero) => (
                <li key={barbero.id} className="flex w-1/2 flex-col items-center gap-2 text-center">
                  {barbero.foto_url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- las fotos vienen de Supabase
                    <img
                      src={barbero.foto_url}
                      alt=""
                      className="h-24 w-24 rounded-full border-2 border-borde object-cover"
                    />
                  ) : (
                    <span className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-borde bg-boton font-titulo text-3xl">
                      {barbero.nombre.charAt(0)}
                    </span>
                  )}
                  <span className="font-medium">{barbero.nombre}</span>
                  {promedioDe(barbero.id) && (
                    <span className="flex items-center gap-1 text-xs text-suave">
                      <Estrellas valor={Number(promedioDe(barbero.id)!.promedio)} tamano={12} />
                      {Number(promedioDe(barbero.id)!.promedio).toFixed(1)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {ultimas.length > 0 && (
          <section className="mt-6 rounded-2xl border border-borde bg-tarjeta px-5 py-8">
            <h2 className="texto-plata text-center text-2xl font-bold tracking-[0.12em] uppercase">
              Lo que dicen nuestros clientes
            </h2>
            <ul className="mt-6 space-y-4">
              {ultimas.map((r, i) => (
                <li key={i} className="border-b border-borde pb-4 last:border-0 last:pb-0">
                  <Estrellas valor={r.estrellas} tamano={14} />
                  <p className="mt-1 text-sm">&quot;{r.comentario}&quot;</p>
                  <p className="mt-1 text-xs text-suave">
                    {r.cliente}, con {r.barbero}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Dónde estamos: el mapa, la dirección, el número y cómo llegar */}
        {(tienePunto || negocio?.direccion) && (
          <section className="mt-6 rounded-2xl border border-borde bg-tarjeta px-5 py-8">
            <h2 className="texto-plata text-center text-2xl font-bold tracking-[0.12em] uppercase">Dónde estamos</h2>
            {tienePunto && (
              <div className="mt-6">
                <Mapa
                  puntos={[
                    {
                      lat: barberia.latitud!,
                      lng: barberia.longitud!,
                      titulo: negocio?.nombre ?? barberia.slug,
                      detalle: negocio?.direccion ?? undefined,
                    },
                  ]}
                  alto={220}
                />
              </div>
            )}
            {negocio?.direccion && (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-sm">
                <MapPin size={15} />
                {negocio.direccion}
              </p>
            )}
            {negocio?.telefono_whatsapp && (
              <p className="mt-1 flex items-center justify-center gap-1.5 text-sm">
                <Phone size={15} />
                <a href={enlaceLlamar(negocio.telefono_whatsapp)} className="underline">
                  {negocio.telefono_whatsapp}
                </a>
              </p>
            )}
            {llegar && (
              <a
                href={llegar}
                target="_blank"
                rel="noopener"
                className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-zinc-600/60 bg-black/30 py-3 text-sm"
              >
                <Navigation size={18} />
                Cómo llegar
              </a>
            )}
          </section>
        )}

        <p className="mt-8 text-center text-xs text-suave">
          <Link href={`/${barberia.slug}/privacidad`} className="underline">
            Política de tratamiento de datos
          </Link>
        </p>
      </div>
    </main>
  );
}
