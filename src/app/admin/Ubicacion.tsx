// El barrio y el punto en el mapa de una barbería, en /admin.
import Link from "next/link";
import { MapPin } from "lucide-react";
import FormConfirmar from "@/components/FormConfirmar";
import { guardarUbicacion } from "./acciones";

export default function Ubicacion({
  id,
  nombre,
  barrioId,
  latitud,
  longitud,
  barrios,
}: {
  id: string;
  nombre: string;
  barrioId: string | null;
  latitud: number | null;
  longitud: number | null;
  barrios: { id: string; nombre: string; ciudad: string }[];
}) {
  const barrio = barrios.find((b) => b.id === barrioId);
  const punto = latitud !== null && longitud !== null ? `${latitud}, ${longitud}` : "";

  return (
    <details className="mt-3 rounded-lg border border-borde p-3">
      <summary className="flex cursor-pointer items-center gap-1.5 font-medium">
        <MapPin size={15} />
        Barrio y mapa:{" "}
        <span className={barrio ? "text-emerald-300" : "text-suave"}>
          {barrio ? `${barrio.nombre} (${barrio.ciudad})` : "sin barrio"}
          {barrio && !punto && " · sin punto en el mapa"}
        </span>
      </summary>
      {barrios.length === 0 ? (
        <p className="mt-2 text-xs text-suave">
          Primero crea los barrios en{" "}
          <Link href="/admin/barrios" className="underline">
            Barrios
          </Link>
          .
        </p>
      ) : (
        <FormConfirmar
          action={guardarUbicacion.bind(null, id)}
          pregunta={`¿Seguro que quieres guardar el barrio y el punto en el mapa de ${nombre}?`}
          className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <label className="text-xs">
            Barrio
            <select
              name="barrio"
              defaultValue={barrioId ?? ""}
              className="mt-1 block w-full rounded-lg border border-borde bg-fondo p-2 text-sm"
            >
              <option value="">Sin barrio (no sale en el directorio)</option>
              {barrios.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nombre} ({b.ciudad})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            Coordenadas
            <input
              name="coordenadas"
              defaultValue={punto}
              placeholder="6.2442, -75.5812"
              className="mt-1 block w-full rounded-lg border border-borde bg-transparent p-2 text-sm"
            />
          </label>
          <button className="rounded-lg border border-borde px-3 py-2 text-xs">Guardar</button>
          <p className="text-xs text-suave sm:col-span-3">
            Para sacar las coordenadas: en Google Maps busca la barbería, mantén presionado el punto exacto y copia los
            números que salen (en el computador, clic derecho sobre el punto y clic en los números).
          </p>
        </FormConfirmar>
      )}
    </details>
  );
}
