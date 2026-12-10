// Página /admin/nueva: crear una barbería y la cuenta de su dueño.
import { headers } from "next/headers";
import { direccionSitio } from "@/lib/sitio";
import FormularioBarberia from "./FormularioBarberia";

export default async function PaginaNueva() {
  const sitio = direccionSitio(await headers()).replace(/^https?:\/\//, "");
  return (
    <section className="max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Nueva barbería</h1>
      <p className="text-sm text-suave">
        Queda lista para usar: horario de lunes a sábado de 8 a. m. a 8 p. m. con pausa de 12 a 1, y dos
        servicios de ejemplo. El dueño los cambia desde su panel.
      </p>
      <FormularioBarberia sitio={sitio} />
    </section>
  );
}
