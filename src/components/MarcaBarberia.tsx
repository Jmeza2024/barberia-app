// El logo y la foto de fondo de cada barbería, según su plan (ver aspectoDe).
/* eslint-disable @next/next/no-img-element -- los logos vienen de Supabase y no tienen un tamaño fijo */
import { Scissors } from "lucide-react";
import Escudo from "./Escudo";
import { aspectoDe, INTEGRADO, type Barberia } from "@/lib/barberia";
import FondoFoto from "./FondoFoto";
import Logo, { MarcaLogo } from "./Logo";

type Datos = Pick<Barberia, "slug" | "plan" | "logo_url" | "fondo_url">;

// La foto de fondo fija. Sin foto, queda el fondo gris carbón normal de la app.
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
        <Escudo className="w-32 drop-shadow-[0_0_30px_rgb(201_164_92/0.25)]" />
        <h1 className="mt-5 text-4xl font-bold tracking-[0.08em] uppercase">{nombre}</h1>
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
