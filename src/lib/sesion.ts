// Averigua quién está conectado y cuál es su ficha de barbero.
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Perfil = {
  id: string;
  nombre: string;
  rol: "dueno" | "barbero";
  activo: boolean;
  barberia_id: string;
  // La dirección de su barbería (ej. "navia" en tuapp.com/navia).
  slug: string;
  // false si el administrador suspendió la barbería (por ejemplo, por no pagar).
  barberia_activa: boolean;
  // Para mostrar su logo en el panel.
  plan: "estandar" | "personalizado";
  logo_url: string | null;
  // La mensualidad: hasta qué día tiene pagado ("AAAA-MM-DD") y cuánto paga.
  pagado_hasta: string | null;
  precio_mensual: number;
};

export async function obtenerPerfil() {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/ingresar");

  const { data: ficha } = await supabase
    .from("estilistas")
    .select("id, nombre, rol, activo, barberia_id, barberias(slug, activa, plan, logo_url, pagado_hasta, precio_mensual)")
    .eq("usuario_id", user.id)
    .maybeSingle<
      Pick<Perfil, "id" | "nombre" | "rol" | "activo" | "barberia_id"> & {
        barberias: Pick<Perfil, "slug" | "plan" | "logo_url" | "pagado_hasta" | "precio_mensual"> & { activa: boolean } | null;
      }
    >();

  const perfil: Perfil | null = ficha
    ? {
        id: ficha.id,
        nombre: ficha.nombre,
        rol: ficha.rol,
        activo: ficha.activo,
        barberia_id: ficha.barberia_id,
        slug: ficha.barberias?.slug ?? "",
        barberia_activa: ficha.barberias?.activa ?? false,
        plan: ficha.barberias?.plan ?? "estandar",
        logo_url: ficha.barberias?.logo_url ?? null,
        pagado_hasta: ficha.barberias?.pagado_hasta ?? null,
        precio_mensual: ficha.barberias?.precio_mensual ?? 0,
      }
    : null;

  return { supabase, usuario: user, perfil };
}

// Para páginas que solo puede ver el dueño.
export async function exigirDueno() {
  const sesion = await obtenerPerfil();
  if (sesion.perfil?.rol !== "dueno" || !sesion.perfil.activo || !sesion.perfil.barberia_activa) {
    redirect("/panel");
  }
  return sesion;
}

// ¿Quien está conectado es administrador del sistema (maneja todas las barberías)?
export async function esAdmin(supabase: Awaited<ReturnType<typeof crearClienteServidor>>) {
  const { data } = await supabase.rpc("soy_admin");
  return data === true;
}

// Para las páginas de /admin.
export async function exigirAdmin() {
  const sesion = await obtenerPerfil();
  if (!(await esAdmin(sesion.supabase))) redirect("/panel");
  return sesion;
}
