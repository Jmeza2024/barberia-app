// La barbería que se está mostrando en la parte pública. Cada una tiene su
// dirección: tuapp.com/navia, tuapp.com/el-corte... La parte después de la
// barra es el "slug" de la barbería.
import "server-only";
import { createClient } from "@supabase/supabase-js";

export type Barberia = {
  id: string;
  slug: string;
  plan: "estandar" | "personalizado";
  logo_url: string | null;
  fondo_url: string | null;
};

// La barbería a la que lleva la dirección sin nada (tuapp.com), para que los
// QR y enlaces viejos sigan funcionando. Se puede cambiar en Netlify con la
// variable BARBERIA_PRINCIPAL (si no está, es "navia").
export const BARBERIA_PRINCIPAL = process.env.BARBERIA_PRINCIPAL?.trim() || "navia";

// Cliente para la parte pública: no usa la sesión, así un barbero conectado
// ve la página igual que cualquier cliente.
export function crearClientePublico() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// Busca una barbería activa por su dirección corta. Devuelve null si no existe.
export async function buscarBarberia(slug: string) {
  const supabase = crearClientePublico();
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return { supabase, barberia: null };
  const { data } = await supabase
    .from("barberias")
    .select("id, slug, plan, logo_url, fondo_url")
    .eq("slug", slug)
    .maybeSingle<Barberia>();
  return { supabase, barberia: data };
}
