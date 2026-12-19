// El directorio de barberías: "¿En qué barrio estás?" con la lista de barrios
// y un buscador. Es la página principal (turnosyabarberia.netlify.app) y
// también /barrios.
import { MapPin } from "lucide-react";
import { crearClientePublico } from "@/lib/barberia";
import BuscadorBarrios, { type Barrio } from "./BuscadorBarrios";

export default async function Directorio() {
  const { data } = await crearClientePublico().rpc("barrios_con_barberias");
  const barrios = ((data as Barrio[] | null) ?? []).map((b) => ({ ...b, barberias: Number(b.barberias) }));

  return (
    <main className="publico mx-auto min-h-svh max-w-md px-4 py-10">
      <div className="text-center">
        <MapPin size={34} className="mx-auto text-suave" />
        <h1 className="texto-plata mt-3 text-3xl font-bold tracking-[0.08em] uppercase">¿En qué barrio estás?</h1>
        <p className="mt-2 text-sm text-suave">Elige tu barrio, mira las barberías que tienes cerca y reserva tu turno.</p>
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
