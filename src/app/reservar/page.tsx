// La dirección vieja /reservar lleva a reservar en la barbería principal.
import { redirect } from "next/navigation";
import { BARBERIA_PRINCIPAL } from "@/lib/barberia";

export default function ReservarViejo() {
  redirect(`/${BARBERIA_PRINCIPAL}/reservar`);
}
