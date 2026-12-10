"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/sesion";
import { crearClienteAdmin, FALTA_LLAVE } from "@/lib/supabase/admin";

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
  if (contrasena.length < 8) return fallo("La contraseña debe tener al menos 8 caracteres");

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
