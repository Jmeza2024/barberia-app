"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/sesion";
import { crearClienteAdmin, FALTA_LLAVE } from "@/lib/supabase/admin";
import { problemaConClave } from "@/lib/claves";

export type EstadoNueva = {
  error: string | null;
  valores: { nombre: string; slug: string; dueno: string; correo: string; plan: string };
  intento: number;
};

// "Barbería El Corte" -> "barberia-el-corte": minúsculas, sin tildes, con guiones.
function aSlug(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

// Crea la barbería y la cuenta de su dueño.
export async function crearBarberia(anterior: EstadoNueva, datos: FormData): Promise<EstadoNueva> {
  const { supabase } = await exigirAdmin();

  const valores = {
    nombre: String(datos.get("nombre") ?? "").trim(),
    slug: aSlug(String(datos.get("slug") ?? "") || String(datos.get("nombre") ?? "")),
    dueno: String(datos.get("dueno") ?? "").trim(),
    correo: String(datos.get("correo") ?? "").trim().toLowerCase(),
    plan: datos.get("plan") === "personalizado" ? "personalizado" : "estandar",
  };
  const contrasena = String(datos.get("contrasena") ?? "");
  const intento = anterior.intento + 1;
  const fallo = (error: string): EstadoNueva => ({ error, valores, intento });

  if (valores.nombre.length < 2) return fallo("Escribe el nombre de la barbería");
  if (valores.slug.length < 3) return fallo("La dirección debe tener al menos 3 letras");
  if (valores.dueno.length < 2) return fallo("Escribe el nombre del dueño");
  const malaClave = problemaConClave(contrasena);
  if (malaClave) return fallo(malaClave);

  const { data: ocupada } = await supabase.from("barberias").select("id").eq("slug", valores.slug).maybeSingle();
  if (ocupada) return fallo(`Ya hay una barbería con la dirección /${valores.slug}. Escribe otra.`);

  // 1. La cuenta del dueño (necesita la llave maestra del servidor).
  const admin = crearClienteAdmin();
  if (!admin) return fallo(FALTA_LLAVE);
  const { data: creado, error: errorCuenta } = await admin.auth.admin.createUser({
    email: valores.correo,
    password: contrasena,
    email_confirm: true,
  });
  if (errorCuenta || !creado.user) {
    return fallo(
      errorCuenta?.message.includes("already")
        ? "Ya existe una cuenta con ese correo"
        : `No se pudo crear la cuenta: ${errorCuenta?.message}`,
    );
  }

  // 2. La barbería con su horario, su dueño y dos servicios de ejemplo.
  const { error } = await supabase.rpc("crear_barberia", {
    p_slug: valores.slug,
    p_nombre: valores.nombre,
    p_plan: valores.plan,
    p_dueno_usuario: creado.user.id,
    p_dueno_nombre: valores.dueno,
  });
  if (error) {
    // Si falla, se borra la cuenta para no dejarla a medias.
    await admin.auth.admin.deleteUser(creado.user.id);
    return fallo(
      /barberias_slug/.test(error.message)
        ? "Esa dirección no se puede usar. Escribe otra."
        : `No se pudo crear la barbería: ${error.message}`,
    );
  }

  revalidatePath("/admin");
  redirect(`/admin?aviso=${encodeURIComponent(`${valores.nombre} quedó lista. ${valores.dueno} entra con ${valores.correo}.`)}`);
}

// Activa o suspende una barbería. Suspendida: su página y su panel dejan de funcionar.
export async function cambiarActiva(id: string, activa: boolean) {
  const { supabase } = await exigirAdmin();
  await supabase.from("barberias").update({ activa }).eq("id", id);
  revalidatePath("/admin");
}

// Estándar (fondo y logo de la app) o personalizado (su logo y su fondo).
export async function cambiarPlan(id: string, plan: "estandar" | "personalizado") {
  const { supabase } = await exigirAdmin();
  await supabase.from("barberias").update({ plan }).eq("id", id);
  revalidatePath("/admin");
}

// Cambia la contraseña del dueño de una barbería, por si la olvidó.
export async function cambiarClaveDueno(id: string, datos: FormData) {
  await exigirAdmin();
  if (!UUID.test(id)) volver("Barbería no válida");
  const clave = String(datos.get("clave") ?? "");
  const mala = problemaConClave(clave);
  if (mala) volver(mala);

  const admin = crearClienteAdmin();
  if (!admin) volver(FALTA_LLAVE);
  const { data: dueno } = await admin
    .from("estilistas")
    .select("nombre, usuario_id")
    .eq("barberia_id", id)
    .eq("rol", "dueno")
    .order("creado_en")
    .limit(1)
    .maybeSingle();
  if (!dueno?.usuario_id) volver("Esa barbería no tiene dueño con cuenta");

  const { error } = await admin.auth.admin.updateUserById(dueno.usuario_id, { password: clave });
  if (error) volver(`No se pudo cambiar la contraseña: ${error.message}`);
  volver(`Contraseña de ${dueno.nombre} cambiada. Mándale la nueva.`);
}

// ---------- Logo y foto de fondo (plan personalizado) ----------
// Se guardan en Supabase Storage, en la carpeta "marcas", una carpeta por
// barbería: marcas/<id de la barbería>/logo-1733800000.png

const TIPOS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const MAXIMO = 4 * 1024 * 1024; // 4 MB
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function volver(texto: string): never {
  redirect(`/admin?aviso=${encodeURIComponent(texto)}`);
}

// Borra las imágenes viejas de ese tipo, menos la que se quiere dejar.
async function borrarViejas(
  supabase: Awaited<ReturnType<typeof exigirAdmin>>["supabase"],
  id: string,
  tipo: "logo" | "fondo",
  dejar?: string,
) {
  const { data } = await supabase.storage.from("marcas").list(id);
  const viejas = (data ?? [])
    .filter((f) => f.name.startsWith(`${tipo}-`) && f.name !== dejar)
    .map((f) => `${id}/${f.name}`);
  if (viejas.length) await supabase.storage.from("marcas").remove(viejas);
}

export async function subirImagen(id: string, tipo: "logo" | "fondo", datos: FormData) {
  const { supabase } = await exigirAdmin();
  if (!UUID.test(id) || (tipo !== "logo" && tipo !== "fondo")) volver("Barbería no válida");

  const archivo = datos.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) volver("Elige una imagen");
  const extension = TIPOS[archivo.type];
  if (!extension) volver("La imagen debe ser PNG, JPG o WEBP");
  if (archivo.size > MAXIMO) volver("La imagen pesa más de 4 MB. Usa una más liviana.");

  // El nombre lleva la hora para que el celular no muestre la imagen vieja guardada.
  const nombre = `${tipo}-${Date.now()}.${extension}`;
  const ruta = `${id}/${nombre}`;
  const { error } = await supabase.storage
    .from("marcas")
    .upload(ruta, archivo, { contentType: archivo.type, cacheControl: "31536000" });
  if (error) volver(`No se pudo subir la imagen: ${error.message}`);

  const url = supabase.storage.from("marcas").getPublicUrl(ruta).data.publicUrl;
  const cambio = tipo === "logo" ? { logo_url: url } : { fondo_url: url };
  const { error: errorGuardar } = await supabase.from("barberias").update(cambio).eq("id", id);
  if (errorGuardar) volver(`No se pudo guardar: ${errorGuardar.message}`);

  await borrarViejas(supabase, id, tipo, nombre);
  revalidatePath("/admin");
  volver(tipo === "logo" ? "Logo subido" : "Foto de fondo subida");
}

export async function quitarImagen(id: string, tipo: "logo" | "fondo") {
  const { supabase } = await exigirAdmin();
  if (!UUID.test(id) || (tipo !== "logo" && tipo !== "fondo")) volver("Barbería no válida");

  const cambio = tipo === "logo" ? { logo_url: null } : { fondo_url: null };
  await supabase.from("barberias").update(cambio).eq("id", id);
  await borrarViejas(supabase, id, tipo);
  revalidatePath("/admin");
  volver(tipo === "logo" ? "Logo quitado" : "Foto de fondo quitada");
}

// ---------- Mensualidad ----------

// Te pagó: la fecha de pago se corre un mes y, si estaba suspendida por no pagar, se activa.
export async function registrarPago(id: string) {
  const { supabase } = await exigirAdmin();
  if (!UUID.test(id)) volver("Barbería no válida");
  const { data, error } = await supabase.rpc("registrar_pago", { p_barberia: id });
  if (error) volver(`No se pudo registrar el pago: ${error.message}`);
  revalidatePath("/admin");
  volver(`Pago registrado. Queda pagada hasta el ${data}.`);
}

// Cambia el precio al mes, la fecha en que empezó y hasta cuándo tiene pagado.
// Si se cambia la fecha de inicio y no se toca la de pago, el pago queda
// un mes después del inicio.
export async function guardarCobro(id: string, datos: FormData) {
  const { supabase } = await exigirAdmin();
  if (!UUID.test(id)) volver("Barbería no válida");
  const fecha = /^\d{4}-\d{2}-\d{2}$/;
  const precio = Math.round(Number(String(datos.get("precio") ?? "").replace(/\D/g, "")) || 0);
  const desde = String(datos.get("cobro_desde") ?? "");
  const desdeAntes = String(datos.get("cobro_desde_antes") ?? "");
  let hasta = String(datos.get("pagado_hasta") ?? "");
  const hastaAntes = String(datos.get("pagado_hasta_antes") ?? "");
  if (!fecha.test(desde)) volver("Elige la fecha en que empezó");
  if (!fecha.test(hasta)) volver("Elige la fecha del próximo pago");

  if (desde !== desdeAntes && hasta === hastaAntes) hasta = sumarMes(desde);
  if (hasta < desde) volver("El próximo pago no puede ser antes de la fecha en que empezó");

  const { error } = await supabase
    .from("barberias")
    .update({ precio_mensual: precio, cobro_desde: desde, pagado_hasta: hasta })
    .eq("id", id);
  if (error) volver(`No se pudo guardar: ${error.message}`);
  revalidatePath("/admin");
  volver("Mensualidad guardada");
}

// "2026-01-31" -> "2026-02-28": un mes después (si el mes es más corto, el último día).
function sumarMes(fecha: string) {
  const [a, m, d] = fecha.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
  const r = new Date(Date.UTC(a, m, Math.min(d, ultimo)));
  return r.toISOString().slice(0, 10);
}

// ---------- Ganancias ----------

const CONCEPTOS = ["mensualidad", "instalacion", "personalizacion", "otro"] as const;

function volverGanancias(texto: string): never {
  redirect(`/admin/ganancias?aviso=${encodeURIComponent(texto)}`);
}

// Anota un cobro: la venta del sistema, el logo y fondo, u otra cosa.
// Una mensualidad anotada aquí no corre la fecha de pago; para eso está "Marcar pagado".
export async function registrarCobro(datos: FormData) {
  const { supabase } = await exigirAdmin();
  const barberia = String(datos.get("barberia") ?? "");
  const concepto = String(datos.get("concepto") ?? "");
  const monto = Math.round(Number(String(datos.get("monto") ?? "").replace(/\D/g, "")) || 0);
  const fecha = String(datos.get("fecha") ?? "");
  const nota = String(datos.get("nota") ?? "").trim().slice(0, 200) || null;

  if (!UUID.test(barberia)) volverGanancias("Elige la barbería");
  if (!CONCEPTOS.includes(concepto as (typeof CONCEPTOS)[number])) volverGanancias("Elige qué le cobraste");
  if (monto <= 0) volverGanancias("Escribe cuánto le cobraste");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) volverGanancias("Elige la fecha del cobro");

  const { error } = await supabase.from("pagos").insert({
    barberia_id: barberia,
    concepto,
    monto,
    nota,
    // Al mediodía de Colombia, para que no cambie de día por la hora.
    pagado_en: `${fecha}T12:00:00-05:00`,
  });
  if (error) volverGanancias(`No se pudo guardar: ${error.message}`);
  revalidatePath("/admin/ganancias");
  volverGanancias("Cobro guardado");
}

// Borra un cobro anotado por error. No cambia la fecha de pago de la barbería.
export async function borrarCobro(id: string) {
  const { supabase } = await exigirAdmin();
  if (!UUID.test(id)) volverGanancias("Cobro no válido");
  const { error } = await supabase.from("pagos").delete().eq("id", id);
  if (error) volverGanancias(`No se pudo borrar: ${error.message}`);
  revalidatePath("/admin/ganancias");
  volverGanancias("Cobro borrado");
}

// ---------- Barrios ----------
// Los barrios del directorio público (/barrios). Cada barbería se pone en
// un barrio y con su punto en el mapa desde /admin.

function volverBarrios(texto: string): never {
  redirect(`/admin/barrios?aviso=${encodeURIComponent(texto)}`);
}

export async function crearBarrio(datos: FormData) {
  const { supabase } = await exigirAdmin();
  const nombre = String(datos.get("nombre") ?? "").trim().replace(/\s+/g, " ");
  const ciudad = String(datos.get("ciudad") ?? "").trim().replace(/\s+/g, " ");
  if (nombre.length < 2 || nombre.length > 60) volverBarrios("Escribe el nombre del barrio");
  if (ciudad.length < 2 || ciudad.length > 60) volverBarrios("Escribe la ciudad");

  const slug = aSlug(`${nombre} ${ciudad}`);
  const { error } = await supabase.from("barrios").insert({ nombre, ciudad, slug });
  if (error) {
    volverBarrios(error.code === "23505" ? `${nombre} (${ciudad}) ya existe` : `No se pudo crear: ${error.message}`);
  }
  revalidatePath("/admin/barrios");
  volverBarrios(`Barrio ${nombre} creado. Ahora ponle barberías desde la lista de Barberías.`);
}

// Borra un barrio. Sus barberías no se borran: solo quedan sin barrio.
export async function borrarBarrio(id: string) {
  const { supabase } = await exigirAdmin();
  if (!UUID.test(id)) volverBarrios("Barrio no válido");
  const { error } = await supabase.from("barrios").delete().eq("id", id);
  if (error) volverBarrios(`No se pudo borrar: ${error.message}`);
  revalidatePath("/admin/barrios");
  volverBarrios("Barrio borrado");
}

// "6.2442, -75.5812" (como lo copia Google Maps) -> [6.2442, -75.5812].
function leerCoordenadas(texto: string): [number, number] | null {
  const numeros = texto.match(/-?\d+(?:\.\d+)?/g);
  if (!numeros || numeros.length !== 2) return null;
  const [lat, lng] = numeros.map(Number);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [lat, lng];
}

// El barrio y el punto en el mapa de una barbería.
export async function guardarUbicacion(id: string, datos: FormData) {
  const { supabase } = await exigirAdmin();
  if (!UUID.test(id)) volver("Barbería no válida");
  const barrio = String(datos.get("barrio") ?? "");
  if (barrio && !UUID.test(barrio)) volver("Elige un barrio de la lista");
  const texto = String(datos.get("coordenadas") ?? "").trim();
  const punto = texto ? leerCoordenadas(texto) : null;
  if (texto && !punto) volver("Las coordenadas no se entienden. Cópialas de Google Maps, por ejemplo: 6.2442, -75.5812");

  const { error } = await supabase
    .from("barberias")
    .update({ barrio_id: barrio || null, latitud: punto?.[0] ?? null, longitud: punto?.[1] ?? null })
    .eq("id", id);
  if (error) volver(`No se pudo guardar: ${error.message}`);
  revalidatePath("/admin");
  revalidatePath("/barrios", "layout");
  volver("Ubicación guardada");
}
