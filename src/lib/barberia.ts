// La barbería que se está mostrando en la parte pública (inicio, reservar, tarjeta).
// Por ahora siempre es la principal (Navia). En la siguiente parte cada barbería
// tendrá su propia dirección (ej. /navia, /el-corte) y esto la leerá de ahí.
import "server-only";
import { createClient } from "@supabase/supabase-js";

export type Barberia = {
  id: string;
  slug: string;
  plan: "estandar" | "personalizado";
  logo_url: string | null;
  fondo_url: string | null;
};

// La dirección corta de la barbería principal. Se puede cambiar en Netlify
// con la variable BARBERIA_PRINCIPAL (si no está, es "navia").
export const BARBERIA_PRINCIPAL = process.env.BARBERIA_PRINCIPAL?.trim() || "navia";

// Cliente para la parte pública: no usa la sesión, así un barbero conectado
// ve la página igual que cualquier cliente.
export function crearClientePublico() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// Busca una barbería activa por su dirección corta. Devuelve null si no existe.
export async function buscarBarberia(slug: string = BARBERIA_PRINCIPAL) {
  const supabase = crearClientePublico();
  const { data } = await supabase
    .from("barberias")
    .select("id, slug, plan, logo_url, fondo_url")
    .eq("slug", slug)
    .maybeSingle<Barberia>();
  return { supabase, barberia: data };
}
