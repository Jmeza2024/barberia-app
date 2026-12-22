// Página /mis-cortes. La lista la arma el celular del cliente con lo que
// recuerda (ver src/app/mis-cortes/MisCortes.tsx).
import type { Metadata } from "next";
import MisCortes from "./MisCortes";

export const metadata: Metadata = {
  title: "Mis cortes · TurnosYa",
  description: "Tus citas y tus tarjetas de cortes en todas las barberías, en un solo lugar.",
};

export default function PaginaMisCortes() {
  return <MisCortes />;
}
