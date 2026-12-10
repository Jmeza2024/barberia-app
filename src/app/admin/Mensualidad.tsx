// La mensualidad de una barbería en /admin: hasta cuándo tiene pagado,
// cuánto paga, el botón para registrar el pago y para cambiar los datos.
import { formatoPesos } from "@/lib/formato";
import { DIAS_DE_AVISO, diasParaPagar, fechaBonita } from "@/lib/mensualidad";
import { guardarCobro, registrarPago } from "./acciones";
import FormConfirmar from "@/components/FormConfirmar";

export default function Mensualidad({
  id,
  precio,
  pagadoHasta,
  cobroDesde,
}: {
  id: string;
  precio: number;
  pagadoHasta: string | null;
  cobroDesde: string | null;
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
          {cobroDesde && <p className="text-xs text-suave">Empezó el {fechaBonita(cobroDesde).toLowerCase()}</p>}
          {pagadoHasta && <p className="text-xs text-suave">Próximo pago: {fechaBonita(pagadoHasta).toLowerCase()}</p>}
        </div>
        <FormConfirmar action={registrarPago.bind(null, id)} pregunta="¿Seguro que quieres marcar pagado un mes? La fecha de pago se corre un mes.">
          <button className="rounded-lg border border-emerald-500/70 px-3 py-2 text-emerald-300">Marcar pagado (1 mes)</button>
        </FormConfirmar>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-suave underline">Cambiar precio o fechas</summary>
        <FormConfirmar
          action={guardarCobro.bind(null, id)}
          pregunta="¿Seguro que quieres cambiar el precio o las fechas?"
          className="mt-2 flex flex-wrap items-end gap-2"
        >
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
            Empezó el
            <input
              name="cobro_desde"
              type="date"
              required
              defaultValue={cobroDesde ?? ""}
              className="mt-1 block rounded-lg border border-borde bg-transparent p-2 text-sm"
            />
          </label>
          <input type="hidden" name="cobro_desde_antes" value={cobroDesde ?? ""} />
          <label className="text-xs">
            Próximo pago
            <input
              name="pagado_hasta"
              type="date"
              required
              defaultValue={pagadoHasta ?? ""}
              className="mt-1 block rounded-lg border border-borde bg-transparent p-2 text-sm"
            />
          </label>
          <input type="hidden" name="pagado_hasta_antes" value={pagadoHasta ?? ""} />
          <button className="rounded-lg border border-borde px-3 py-2 text-xs">Guardar</button>
          <p className="w-full text-xs text-suave">
            Si cambias solo la fecha en que empezó, el próximo pago queda un mes después.
          </p>
        </FormConfirmar>
      </details>
    </div>
  );
}
