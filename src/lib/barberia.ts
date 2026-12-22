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
  latitud?: number | null;
  longitud?: number | null;
};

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
    .select("id, slug, plan, logo_url, fondo_url, latitud, longitud")
    .eq("slug", slug)
    .maybeSingle<Barberia>();
  return { supabase, barberia: data };
}

// Cómo se ve cada barbería:
// - Plan estándar: el diseño básico (escudo con tijeras y foto genérica de
//   barbería de fondo).
// - Plan personalizado: su logo y su foto, cuando se suben en /admin.
// La foto de fondo del plan estándar (public/fondo-generico.jpg, de Unsplash).
export const FONDO_GENERICO = "/fondo-generico.jpg";

export function aspectoDe(b: Pick<Barberia, "slug" | "plan" | "logo_url" | "fondo_url">) {
  if (b.plan !== "personalizado") return { logo: null, fondo: FONDO_GENERICO, dorado: true };
  return { dorado: false, logo: b.logo_url, fondo: b.fondo_url };
}

// La clase que va en el <main> de las páginas públicas: "dorado" cambia los
// detalles plateados por dorados (ver globals.css).
export function claseAspecto(b: Pick<Barberia, "slug" | "plan" | "logo_url" | "fondo_url"> | null) {
  return b && aspectoDe(b).dorado ? "publico dorado" : "publico";
}
