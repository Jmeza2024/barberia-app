// La dirección vieja /tarjeta lleva a la tarjeta de la barbería principal.
import { redirect } from "next/navigation";
import { BARBERIA_PRINCIPAL } from "@/lib/barberia";

export default async function TarjetaVieja({ searchParams }: { searchParams: Promise<{ tel?: string }> }) {
  const { tel } = await searchParams;
  redirect(`/${BARBERIA_PRINCIPAL}/tarjeta${tel ? `?tel=${encodeURIComponent(tel)}` : ""}`);
}
