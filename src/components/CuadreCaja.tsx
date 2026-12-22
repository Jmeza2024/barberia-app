// Cómo entró la plata y cuánto efectivo debe haber en la caja.
// Se usa en el cierre pendiente y en cada cierre guardado.
import { formatoPesos } from "@/lib/formato";

const fila = "flex items-baseline justify-between gap-2 py-1.5";

export default function CuadreCaja({
  efectivo,
  transferencia,
  tarjeta,
  vales,
  gastos,
  contado,
}: {
  efectivo: number;
  transferencia: number;
  tarjeta: number;
  vales: number;
  gastos: number;
  contado?: number | null;
}) {
  // Los vales y los gastos se pagan con la plata de la caja.
  const enCaja = efectivo - vales - gastos;
  const diferencia = contado == null ? null : contado - enCaja;

  return (
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      <div className="rounded-xl border border-borde bg-tarjeta p-4 text-sm">
        <h2 className="font-semibold">Cómo entró la plata</h2>
        <div className="mt-2 divide-y divide-borde">
          <p className={fila}><span>Efectivo</span><strong>{formatoPesos(efectivo)}</strong></p>
          <p className={fila}><span>Transferencia (incluye anticipos)</span><strong>{formatoPesos(transferencia)}</strong></p>
          <p className={fila}><span>Tarjeta</span><strong>{formatoPesos(tarjeta)}</strong></p>
        </div>
      </div>
      <div className="rounded-xl border border-borde bg-tarjeta p-4 text-sm">
        <h2 className="font-semibold">Efectivo en la caja</h2>
        <div className="mt-2 divide-y divide-borde">
          <p className={fila}><span>Entró en efectivo</span><span>{formatoPesos(efectivo)}</span></p>
          <p className={fila}><span>− Vales entregados</span><span>{formatoPesos(vales)}</span></p>
          <p className={fila}><span>− Gastos</span><span>{formatoPesos(gastos)}</span></p>
          <p className={fila}><strong>= Debe haber</strong><strong>{formatoPesos(enCaja)}</strong></p>
          {contado != null && (
            <p className={fila}><span>Contaste</span><span>{formatoPesos(contado)}</span></p>
          )}
        </div>
        {diferencia !== null && (
          <p
            className={`mt-2 rounded-lg p-2 text-center font-semibold ${
              diferencia === 0 ? "bg-emerald-950/60 text-emerald-200" : "bg-red-950/60 text-red-200"
            }`}
          >
            {diferencia === 0
              ? "La caja cuadra"
              : diferencia > 0
                ? `Sobran ${formatoPesos(diferencia)}`
                : `Faltan ${formatoPesos(-diferencia)}`}
          </p>
        )}
        <p className="mt-2 text-xs text-suave">
          Sin contar la base con la que abres la caja. Si pagaste un gasto por transferencia, no salió de la caja.
        </p>
      </div>
    </div>
  );
}
