// La dirección vieja /tarjeta lleva a la página principal para elegir barbería.
import { redirect } from "next/navigation";

export default function TarjetaVieja() {
  redirect("/");
}
