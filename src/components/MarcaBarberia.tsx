// El logo y la foto de fondo de cada barbería, según su plan (ver aspectoDe).
/* eslint-disable @next/next/no-img-element -- los logos vienen de Supabase y no tienen un tamaño fijo */
import { Scissors } from "lucide-react";
import { aspectoDe, INTEGRADO, type Barberia } from "@/lib/barberia";
import FondoFoto from "./FondoFoto";
import Logo, { MarcaLogo } from "./Logo";

type Datos = Pick<Barberia, "slug" | "plan" | "logo_url" | "fondo_url">;

// La foto de fondo fija. Sin foto, queda el fondo oscuro normal de la app.
export function FondoBarberia({ barberia }: { barberia: Datos }) {
  const { fondo } = aspectoDe(barberia);
  if (!fondo) return null;
  return <FondoFoto src={fondo === INTEGRADO ? undefined : fondo} />;
}

// La portada: el logo grande, o el nombre escrito si no tiene logo.
export function PortadaBarberia({ barberia, nombre }: { barberia: Datos; nombre: string }) {
  const { logo } = aspectoDe(barberia);

  if (!logo) {
    return (
      <>
        <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/70">
          <Scissors size={36} />
        </span>
        <h1 className="texto-plata mt-5 text-4xl font-bold tracking-[0.08em] uppercase">{nombre}</h1>
      </>
    );
  }

  return (
    <>
      {/* El logo hace de título. El nombre queda escrito para Google y lectores de pantalla. */}
      <h1 className="sr-only">{nombre}</h1>
      {logo === INTEGRADO ? (
        <Logo className="w-64 drop-shadow-[0_0_40px_rgb(255_255_255/0.25)] sm:w-72" />
      ) : (
        <img src={logo} alt="" className="max-h-72 w-64 object-contain drop-shadow-[0_0_40px_rgb(255_255_255/0.25)] sm:w-72" />
      )}
    </>
  );
}

// El logo pequeño, para la esquina del panel.
export function MarcaPequena({ barberia }: { barberia: Datos }) {
  const { logo } = aspectoDe(barberia);
  if (logo === INTEGRADO) return <MarcaLogo className="h-10 w-10" />;
  if (logo) return <img src={logo} alt="" className="h-10 w-10 rounded-full border border-borde bg-black object-contain" />;
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-borde">
      <Scissors size={18} />
    </span>
  );
}
