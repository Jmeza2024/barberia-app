"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirDueno } from "@/lib/sesion";

function volver(aviso: string): never {
  redirect(`/panel/anticipo?aviso=${encodeURIComponent(aviso)}`);
}

// Guarda si la barbería pide anticipo al reservar, cuánto y a qué cuenta.
export async function guardarAnticipo(datos: FormData) {
  const { supabase, perfil } = await exigirDueno();
  const activo = datos.get("activo") === "on";
  const valor = Number(String(datos.get("valor") ?? "").replace(/\D/g, ""));
  const cuenta = String(datos.get("cuenta") ?? "").trim();

  if (!Number.isInteger(valor) || valor < 1000 || valor > 1000000) {
    volver("El anticipo debe ser de $1.000 a $1.000.000");
  }
  if (cuenta.length > 200) volver("Los datos de la cuenta son muy largos (máximo 200 letras)");
  if (activo && !cuenta) volver("Escribe a qué cuenta te pagan (ej. Nequi 300 123 4567 a nombre de Gabriel)");

  const { error } = await supabase
    .from("negocio")
    .update({ anticipo_activo: activo, anticipo_valor: valor, anticipo_cuenta: cuenta || null })
    .eq("barberia_id", perfil!.barberia_id);
  if (error) volver(`No se pudo guardar: ${error.message}`);

  revalidatePath("/panel/anticipo");
  volver(activo ? "Guardado. Desde ahora se pide anticipo al reservar" : "Guardado. Ya no se pide anticipo");
}
