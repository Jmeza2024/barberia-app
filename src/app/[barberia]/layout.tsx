// Todas las páginas públicas de una barbería. Pone su nombre en la pestaña
// del navegador y cuando se comparte el enlace por WhatsApp.
import type { Metadata } from "next";
import { buscarBarberia } from "@/lib/barberia";

export async function generateMetadata({ params }: { params: Promise<{ barberia: string }> }): Promise<Metadata> {
  const { supabase, barberia } = await buscarBarberia((await params).barberia);
  if (!barberia) return {};
  const { data } = await supabase.from("negocio").select("nombre").eq("barberia_id", barberia.id).maybeSingle();
  const nombre = data?.nombre ?? "Barbería";
  return { title: nombre, description: `Reserva tu cita en ${nombre}` };
}

export default function LayoutBarberia({ children }: { children: React.ReactNode }) {
  return children;
}
