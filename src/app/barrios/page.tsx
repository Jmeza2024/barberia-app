// Página /barrios: el directorio. "¿En qué barrio estás?" y la lista de los
// barrios que el administrador creó, con un buscador.
import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { crearClientePublico } from "@/lib/barberia";
import BuscadorBarrios, { type Barrio } from "./BuscadorBarrios";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Barberías por barrio",
  description: "Encuentra una barbería en tu barrio, mira cuáles están abiertas y reserva tu cita.",
};

export default async function PaginaBarrios() {
  const { data } = await crearClientePublico().rpc("barrios_con_barberias");
  const barrios = ((data as Barrio[] | null) ?? []).map((b) => ({ ...b, barberias: Number(b.barberias) }));

  return (
    <main className="publico mx-auto min-h-svh max-w-md px-4 py-10">
      <div className="text-center">
        <MapPin size={34} className="mx-auto text-suave" />
        <h1 className="texto-plata mt-3 text-3xl font-bold tracking-[0.08em] uppercase">¿En qué barrio estás?</h1>
        <p className="mt-2 text-sm text-suave">Elige tu barrio y mira las barberías que tienes cerca.</p>
      </div>
      <div className="mt-8">
        {barrios.length === 0 ? (
          <p className="text-center text-sm text-suave">Muy pronto podrás ver aquí las barberías de tu barrio.</p>
        ) : (
          <BuscadorBarrios barrios={barrios} />
        )}
      </div>
    </main>
  );
}
