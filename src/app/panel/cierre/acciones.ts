"use server";
// Acciones del cierre de caja. Todo lo revisa también la base de datos:
// solo el dueño puede cerrar, anotar vales o gastos y marcar pagos.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirDueno } from "@/lib/sesion";

function conError(mensaje: string, ruta = "/panel/cierre"): never {
  redirect(`${ruta}?error=${encodeURIComponent(mensaje)}`);
}

function leerMonto(datos: FormData) {
  const monto = Number(datos.get("monto"));
  if (!Number.isFinite(monto) || monto < 100 || monto > 100_000_000) {
    conError("Escribe un valor válido, por ejemplo 20000.");
  }
  return Math.round(monto);
}

export async function cerrarVentas(datos: FormData) {
  const { supabase } = await exigirDueno();
  const desde = String(datos.get("desde") ?? "") || null;
  // El efectivo que el dueño contó en la caja (opcional), para ver si cuadra.
  const textoContado = String(datos.get("contado") ?? "").replace(/\D/g, "");
  const contado = textoContado ? Number(textoContado) : null;
  const { data, error } = await supabase.rpc("cerrar_ventas", { p_desde: desde, p_contado: contado });
  if (error) conError(error.message);
  revalidatePath("/panel/cierre");
  revalidatePath("/panel/reportes");
  redirect(`/panel/cierre/${data}?aviso=cerrado`);
}

export async function agregarVale(datos: FormData) {
  const { supabase } = await exigirDueno();
  const monto = leerMonto(datos);
  const estilista = String(datos.get("barbero") ?? "");
  if (!estilista) conError("Elige a qué barbero le diste el vale.");
  const nota = String(datos.get("nota") ?? "").trim().slice(0, 120) || null;
  const { error } = await supabase.from("vales").insert({ estilista_id: estilista, monto, nota });
  if (error) conError(error.message);
  revalidatePath("/panel/cierre");
}

export async function borrarVale(id: string) {
  const { supabase } = await exigirDueno();
  const { error } = await supabase.from("vales").delete().eq("id", id);
  if (error) conError(error.message);
  revalidatePath("/panel/cierre");
}

export async function agregarGasto(datos: FormData) {
  const { supabase } = await exigirDueno();
  const monto = leerMonto(datos);
  const concepto = String(datos.get("concepto") ?? "").trim().slice(0, 80);
  if (!concepto) conError("Escribe en qué fue el gasto, por ejemplo Arriendo.");
  const { error } = await supabase.from("gastos").insert({ concepto, monto });
  if (error) conError(error.message);
  revalidatePath("/panel/cierre");
}

export async function borrarGasto(id: string) {
  const { supabase } = await exigirDueno();
  const { error } = await supabase.from("gastos").delete().eq("id", id);
  if (error) conError(error.message);
  revalidatePath("/panel/cierre");
}

export async function marcarPagado(cierreId: string, liquidacionId: string, pagado: boolean) {
  const { supabase } = await exigirDueno();
  const { error } = await supabase.rpc("marcar_pagado", { p_liquidacion: liquidacionId, p_pagado: pagado });
  if (error) conError(error.message, `/panel/cierre/${cierreId}`);
  revalidatePath(`/panel/cierre/${cierreId}`);
  revalidatePath("/panel/cierre");
}
