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
};

export async function obtenerPerfil() {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/ingresar");

  const { data: ficha } = await supabase
    .from("estilistas")
    .select("id, nombre, rol, activo, barberia_id, barberias(slug)")
    .eq("usuario_id", user.id)
    .maybeSingle<Omit<Perfil, "slug"> & { barberias: { slug: string } | null }>();

  const perfil: Perfil | null = ficha
    ? {
        id: ficha.id,
        nombre: ficha.nombre,
        rol: ficha.rol,
        activo: ficha.activo,
        barberia_id: ficha.barberia_id,
        slug: ficha.barberias?.slug ?? "",
      }
    : null;

  return { supabase, usuario: user, perfil };
}

// Para páginas que solo puede ver el dueño.
export async function exigirDueno() {
  const sesion = await obtenerPerfil();
  if (sesion.perfil?.rol !== "dueno" || !sesion.perfil.activo) redirect("/panel");
  return sesion;
}
