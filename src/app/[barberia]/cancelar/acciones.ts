"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

// Cancela una cita desde "¿Quieres cancelar una cita?" y vuelve a la lista.
export async function cancelarDesdeLista(slug: string, telefono: string, codigo: string) {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("cancelar_cita", { p_codigo: codigo });
  const aviso = error ? "No se pudo cancelar la cita. Intenta otra vez." : "Listo, tu cita quedó cancelada.";
  redirect(`/${slug}/cancelar?tel=${encodeURIComponent(telefono)}&aviso=${encodeURIComponent(aviso)}`);
}
