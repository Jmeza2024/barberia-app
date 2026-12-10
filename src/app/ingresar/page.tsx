// Página /ingresar: el login del dueño y los barberos de todas las
// barberías. Como todavía no sabemos de qué barbería es quien entra,
// no lleva el logo ni las fotos de ninguna.
import { Scissors } from "lucide-react";
import FormularioIngreso from "./FormularioIngreso";

export const metadata = { title: "Ingreso del equipo" };

export default function PaginaIngresar() {
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-borde">
        <Scissors size={26} />
      </div>
      <h1 className="mt-4 text-3xl font-bold uppercase">Ingreso del equipo</h1>
      <p className="mt-1 text-sm text-suave">Para el dueño y los barberos.</p>
      <FormularioIngreso />
    </main>
  );
}
