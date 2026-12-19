// La página principal (turnosyabarberia.netlify.app): el directorio de
// barberías por barrio. Aquí llega la gente de la publicidad.
import type { Metadata } from "next";
import Directorio from "@/components/Directorio";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Turnos Ya Barbería: reserva en la barbería de tu barrio",
  description: "Encuentra una barbería en tu barrio, mira cuáles están abiertas y reserva tu turno.",
};

export default function Inicio() {
  return <Directorio />;
}
