// La página principal de TurnosYa (y /barrios): aquí llega la gente de la
// publicidad. Busca barberías cerca, por barrio, y reserva.
import Link from "next/link";
import { CalendarCheck, MapPinned, MessageCircle, Scissors, Store } from "lucide-react";
import { crearClientePublico } from "@/lib/barberia";
import { cargarBarberias } from "@/lib/directorio";
import BuscadorBarrios, { type Barrio } from "./BuscadorBarrios";
import Cercanas from "./turnosya/Cercanas";
import MarcaTurnosYa from "./turnosya/Marca";

// El WhatsApp de TurnosYa, para las barberías que quieren unirse.
const WHATSAPP_UNETE = "573138300951";
const MENSAJE_UNETE = "Hola, tengo una barbería y quiero estar en TurnosYa. ¿Cómo funciona?";

const PASOS = [
  { icono: MapPinned, titulo: "Elige tu barbería", texto: "Mira las de tu barrio, sus estrellas y cuáles están abiertas." },
  { icono: Scissors, titulo: "Elige corte y barbero", texto: "Ves los precios y escoges con quién te quieres cortar." },
  { icono: CalendarCheck, titulo: "Llega a tu hora", texto: "Reservas en segundos y te recordamos tu cita. Sin filas." },
];

export default async function Directorio() {
  const [{ data }, barberias] = await Promise.all([
    crearClientePublico().rpc("barrios_con_barberias"),
    cargarBarberias(),
  ]);
  const barrios = ((data as Barrio[] | null) ?? []).map((b) => ({ ...b, barberias: Number(b.barberias) }));
  const abiertas = barberias.filter((b) => b.estado === "abierta").length;

  return (
    <div className="relative min-h-svh overflow-hidden bg-ty text-white">
      {/* Un brillo verde detrás del título */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[130%] max-w-6xl -translate-x-1/2 rounded-full bg-ya/15 blur-3xl"
        aria-hidden
      />
      <main className="relative mx-auto max-w-md px-4 pt-5 pb-10 md:max-w-3xl md:px-8 lg:max-w-5xl">
        <header className="relative flex items-center justify-between">
          <MarcaTurnosYa />
          <nav className="flex items-center gap-4">
            <a href="#unete" className="text-xs font-semibold text-zinc-400 underline-offset-4 hover:text-ya hover:underline">
              ¿Tienes barbería?
            </a>
            <Link href="/mis-cortes" className="rounded-full border border-ya/60 px-3 py-1.5 text-xs font-semibold text-ya">
              Mis cortes
            </Link>
          </nav>
        </header>

        <section className="relative mt-10">
          <h1 className="font-marca text-[44px] leading-[0.95] tracking-wide uppercase md:text-6xl lg:text-7xl">
            Reserva tu corte <span className="text-ya">en 30 segundos</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-zinc-300 md:text-lg">
            Sin llamar ni hacer fila. Mira las barberías de tu barrio, elige tu barbero y listo.
          </p>
          {barberias.length > 0 && (
            <p className="mt-3 flex items-center gap-2 text-sm text-zinc-400">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ya opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ya" />
              </span>
              {abiertas === 1 ? "1 barbería abierta ahora" : `${abiertas} barberías abiertas ahora`}
            </p>
          )}
        </section>

        <section className="relative mt-8">
          <h2 className="font-marca text-3xl tracking-wide uppercase md:text-4xl">¿En qué barrio estás?</h2>
          <div className="mt-4">
            {barrios.length === 0 ? (
              <p className="text-sm text-zinc-400">Muy pronto podrás ver aquí las barberías de tu barrio.</p>
            ) : (
              <BuscadorBarrios barrios={barrios} />
            )}
          </div>
        </section>

        <div className="relative mt-10 md:mt-14">
          <Cercanas barberias={barberias} />
        </div>

        <section className="mt-12">
          <h2 className="font-marca text-3xl tracking-wide uppercase md:text-4xl">Cómo funciona</h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {PASOS.map(({ icono: Icono, titulo, texto }, i) => (
              <li key={titulo} className="flex gap-4 rounded-2xl bg-ty-tarjeta p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ya text-ty">
                  <Icono size={22} />
                </span>
                <div>
                  <p className="font-bold">
                    <span className="text-ya">{i + 1}.</span> {titulo}
                  </p>
                  <p className="mt-0.5 text-sm text-zinc-400">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="unete" className="mt-12 scroll-mt-6 rounded-3xl border border-ya/40 bg-gradient-to-b from-ya/15 to-transparent p-6 md:p-10">
          <Store size={30} className="text-ya" />
          <h2 className="mt-3 font-marca text-3xl leading-none tracking-wide uppercase">¿Tienes barbería?</h2>
          <p className="mt-3 max-w-xl text-sm text-zinc-300 md:text-base">
            Recibe reservas por internet, deja de perder clientes por no contestar el teléfono y lleva tus ventas y la
            comisión de tus barberos en un solo lugar.
          </p>
          <a
            href={`https://wa.me/${WHATSAPP_UNETE}?text=${encodeURIComponent(MENSAJE_UNETE)}`}
            target="_blank"
            rel="noopener"
            className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-ya py-4 font-bold text-ty md:inline-flex md:px-12"
          >
            <MessageCircle size={20} />
            Quiero unirme
          </a>
        </section>

        <footer className="mt-10 text-center text-xs text-zinc-600">
          <MarcaTurnosYa tamano="text-base" icono="h-5 w-5" />
          <p className="mt-2">Hecho en Colombia</p>
        </footer>
      </main>
    </div>
  );
}
