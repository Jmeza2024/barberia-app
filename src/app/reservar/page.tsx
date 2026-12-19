// La dirección vieja /reservar lleva a la página principal para elegir barbería.
import { redirect } from "next/navigation";

export default function ReservarViejo() {
  redirect("/");
}
