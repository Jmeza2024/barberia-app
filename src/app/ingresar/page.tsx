// Página /ingresar: el login del dueño y los barberos de todas las
// barberías. Como todavía no sabemos de qué barbería es quien entra,
// lleva la marca TurnosYa y no el logo de ninguna.
import MarcaTurnosYa from "@/components/turnosya/Marca";
import FormularioIngreso from "./FormularioIngreso";

export const metadata = { title: "Ingreso del equipo" };

export default function PaginaIngresar() {
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <MarcaTurnosYa tamano="text-2xl" icono="h-9 w-9" />
      <h1 className="mt-8 text-3xl font-bold uppercase">Ingreso del equipo</h1>
      <p className="mt-1 text-sm text-suave">Para el dueño y los barberos.</p>
      <FormularioIngreso />
    </main>
  );
}
