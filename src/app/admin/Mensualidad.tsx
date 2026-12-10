// La mensualidad de una barbería en /admin: hasta cuándo tiene pagado,
// cuánto paga, el botón para registrar el pago y para cambiar los datos.
import { formatoPesos } from "@/lib/formato";
import { DIAS_DE_AVISO, diasParaPagar, fechaBonita } from "@/lib/mensualidad";
import { guardarCobro, registrarPago } from "./acciones";

export default function Mensualidad({
  id,
  precio,
  pagadoHasta,
}: {
  id: string;
  precio: number;
  pagadoHasta: string | null;
}) {
  const dias = diasParaPagar(pagadoHasta);
  const estado =
    dias === null
      ? { texto: "Sin fecha de pago", color: "text-suave" }
      : dias < 0
        ? { texto: `Vencida hace ${-dias} día(s)`, color: "text-red-400" }
        : dias <= DIAS_DE_AVISO
          ? { texto: dias === 0 ? "Vence hoy" : `Vence en ${dias} día(s)`, color: "text-amber-300" }
          : { texto: "Al día", color: "text-emerald-300" };

  return (
    <div className="mt-3 rounded-lg border border-borde p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">
            Mensualidad {precio > 0 ? formatoPesos(precio) : "(sin precio)"} ·{" "}
            <span className={estado.color}>{estado.texto}</span>
          </p>
          {pagadoHasta && <p className="text-xs text-suave">Pagada hasta el {fechaBonita(pagadoHasta).toLowerCase()}</p>}
        </div>
        <form action={registrarPago.bind(null, id)}>
          <button className="rounded-lg border border-emerald-500/70 px-3 py-2 text-emerald-300">Marcar pagado (1 mes)</button>
        </form>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-suave underline">Cambiar precio o fecha</summary>
        <form action={guardarCobro.bind(null, id)} className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-xs">
            Precio al mes
            <input
              name="precio"
              inputMode="numeric"
              defaultValue={precio || ""}
              placeholder="50000"
              className="mt-1 block w-28 rounded-lg border border-borde bg-transparent p-2 text-sm"
            />
          </label>
          <label className="text-xs">
            Pagada hasta
            <input
              name="pagado_hasta"
              type="date"
              required
              defaultValue={pagadoHasta ?? ""}
              className="mt-1 block rounded-lg border border-borde bg-transparent p-2 text-sm"
            />
          </label>
          <button className="rounded-lg border border-borde px-3 py-2 text-xs">Guardar</button>
        </form>
      </details>
    </div>
  );
}
