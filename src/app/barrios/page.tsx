// Página /barrios: el mismo directorio de la página principal.
import type { Metadata } from "next";
import Directorio from "@/components/Directorio";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Barberías por barrio",
  description: "Encuentra una barbería en tu barrio, mira cuáles están abiertas y reserva tu turno.",
};

export default function PaginaBarrios() {
  return <Directorio />;
}
