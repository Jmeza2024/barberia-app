"use server";
// Acciones sobre una cita. No revisamos aquí si la cita es de este barbero:
// eso lo hace la base de datos con las reglas RLS. Si un barbero intenta
// cambiar una cita ajena, la actualización simplemente no afecta ninguna fila.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

const FORMAS_PAGO = ["efectivo", "transferencia", "tarjeta"];

export async function marcarEstado(id: string, estado: "atendida" | "no_vino" | "confirmada", datos?: FormData) {
  const supabase = await crearClienteServidor();
  const { data: cita } = await supabase
    .from("citas")
    .update({ estado })
    .eq("id", id)
    .select("cliente_id, gratis")
    .maybeSingle();
  revalidatePath(`/panel/cita/${id}`);

  // La venta se crea sola al marcarla Atendida; aquí le ponemos cómo pagó,
  // para que el efectivo de la caja cuadre en el cierre.
  const formaPago = String(datos?.get("forma_pago") ?? "");
  if (estado === "atendida" && cita && FORMAS_PAGO.includes(formaPago)) {
    await supabase.from("ventas").update({ forma_pago: formaPago }).eq("cita_id", id);
  }

  // ¿Con este corte completó la tarjeta? Entonces mostramos el botón para avisarle.
  if (estado === "atendida" && cita && !cita.gratis) {
    const { data } = await supabase.rpc("tarjeta_de", { p_cliente: cita.cliente_id });
    const tarjeta = (data as { sellos: number; gratis_disponibles: number }[] | null)?.[0];
    if (tarjeta && tarjeta.sellos === 0 && tarjeta.gratis_disponibles > 0) {
      redirect(`/panel/cita/${id}?aviso=premio`);
    }
  }
}

export async function cancelarCita(id: string, datos: FormData) {
  const supabase = await crearClienteServidor();
  const motivo = String(datos.get("motivo") ?? "").trim() || "Cancelada por la barbería";
  await supabase
    .from("citas")
    .update({ estado: "cancelada", motivo_cancelacion: motivo })
    .eq("id", id)
    .eq("estado", "confirmada");
  // ?aviso=cancelada hace que la página muestre el botón para avisar al cliente.
  redirect(`/panel/cita/${id}?aviso=cancelada`);
}

export async function cambiarHora(id: string, estilistaId: string, inicio: string, duracionMin: number) {
  const supabase = await crearClienteServidor();
  const fin = new Date(new Date(inicio).getTime() + duracionMin * 60_000).toISOString();

  const { error } = await supabase
    .from("citas")
    .update({ estilista_id: estilistaId, inicio, fin, recordatorio_enviado: false })
    .eq("id", id);

  // Si otra cita tomó esa hora justo antes, la base de datos lo rechaza.
  if (error) redirect(`/panel/cita/${id}?error=ocupada`);
  redirect(`/panel/cita/${id}?aviso=cambiada`);
}

// El barbero aprueba o rechaza la foto del comprobante del anticipo.
// Si la rechaza, el cliente tiene otros 30 minutos para subir otra.
export async function revisarComprobante(id: string, aprobado: boolean) {
  const supabase = await crearClienteServidor();
  await supabase.rpc("revisar_comprobante", { p_cita: id, p_aprobado: aprobado });
  revalidatePath(`/panel/cita/${id}`);
  revalidatePath("/panel");
}

// Cuando el corte se va a demorar más (un diseño, un tinte...), el barbero
// alarga la cita. Si choca con la siguiente cita, la base de datos no deja
// guardarlo y le decimos con quién choca para que lo arregle primero.
// Los minutos que el barbero escribe a mano (de 1 a 240).
export async function ajustarDuracionEscrita(id: string, datos: FormData) {
  const minutos = Math.round(Number(datos.get("minutos")));
  if (!(minutos >= 1 && minutos <= 240)) redirect(`/panel/cita/${id}?error=minutos`);
  await ajustarDuracion(id, minutos);
}

export async function ajustarDuracion(id: string, minutos: number) {
  const supabase = await crearClienteServidor();
  const { data: cita } = await supabase
    .from("citas")
    .select("inicio, fin, estilista_id")
    .eq("id", id)
    .maybeSingle();
  if (!cita) redirect(`/panel/cita/${id}`);

  const nuevoFin = new Date(new Date(cita.fin).getTime() + minutos * 60_000).toISOString();
  const { error } = await supabase.from("citas").update({ fin: nuevoFin }).eq("id", id);

  if (error) {
    const { data: choque } = await supabase
      .from("citas")
      .select("inicio, clientes(nombre)")
      .eq("estilista_id", cita.estilista_id)
      .in("estado", ["confirmada", "atendida"])
      .neq("id", id)
      .lt("inicio", nuevoFin)
      .gt("fin", cita.fin)
      .order("inicio")
      .limit(1)
      .maybeSingle<{ inicio: string; clientes: { nombre: string } | null }>();
    const con = choque
      ? `&con=${encodeURIComponent(choque.clientes?.nombre ?? "otro cliente")}&a=${encodeURIComponent(choque.inicio)}`
      : "";
    redirect(`/panel/cita/${id}?error=choque${con}`);
  }
  revalidatePath(`/panel/cita/${id}`);
  revalidatePath("/panel");
  redirect(`/panel/cita/${id}?aviso=alargada`);
}
