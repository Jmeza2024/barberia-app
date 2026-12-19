"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirDueno } from "@/lib/sesion";

// El dueño oculta una reseña ofensiva (o la vuelve a mostrar). Las estrellas no se pueden cambiar.
export async function ocultarCalificacion(id: string, oculta: boolean) {
  const { supabase } = await exigirDueno();
  const { error } = await supabase.rpc("ocultar_calificacion", { p_id: id, p_oculta: oculta });
  if (error) redirect(`/panel/calificaciones?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/panel/calificaciones");
}
