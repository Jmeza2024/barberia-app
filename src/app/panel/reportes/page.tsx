// Página /panel/reportes: solo el dueño. Cuánto vendió cada barbero en un
// día, una semana, un mes o unas fechas a mano; cómo entró la plata
// (efectivo, transferencia, tarjeta), comisiones, gastos y la ganancia.
// El % de comisión se cambia en Barberos, no aquí, para no tocarlo por error.
import Link from "next/link";
import { exigirDueno } from "@/lib/sesion";
import { enlaceCompartirWhatsApp, formatoPesos, partesDeFecha } from "@/lib/formato";
import { leerPeriodo, parametrosDe, type TipoPeriodo } from "@/lib/periodos";
import { armarReporte, reporteEnTexto, variacion } from "@/lib/reportes";
import { PRODUCTOS_ACTIVOS } from "@/lib/funciones";

const pestanas: { tipo: TipoPeriodo; nombre: string }[] = [
  { tipo: "dia", nombre: "Día" },
  { tipo: "semana", nombre: "Semana" },
  { tipo: "mes", nombre: "Mes" },
  { tipo: "rango", nombre: "Fechas" },
];
const estiloBoton = "rounded-lg border border-borde px-3 py-2";
const estiloCampo = "rounded-lg border border-borde bg-transparent p-2";
const fila = "flex items-baseline justify-between gap-2 py-1.5";

export default async function PaginaReportes({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; fecha?: string; desde?: string; hasta?: string }>;
}) {
  const { supabase } = await exigirDueno();
  const periodo = leerPeriodo(await searchParams);
  const reporte = await armarReporte(supabase, periodo);
  const t = reporte.totales;
  const x = reporte.extra;
  const cambio = reporte.comparacion ? variacion(t.total, reporte.comparacion.total) : null;
  const maximoDia = Math.max(...reporte.dias.map((d) => d.total), 1);

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Reportes</h1>
        <Link href="/panel/cierre" className="rounded-xl boton-plata px-4 py-2 text-sm font-semibold text-ty">
          Cierre de caja
        </Link>
      </div>

      {/* Elegir el tipo de periodo */}
      <nav className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-white/10 p-1 text-sm">
        {pestanas.map((p) => (
          <Link
            key={p.tipo}
            href={`/panel/reportes?periodo=${p.tipo}`}
            className={`rounded-lg py-2 text-center ${
              periodo.tipo === p.tipo ? "bg-ya font-semibold text-ty" : ""
            }`}
          >
            {p.nombre}
          </Link>
        ))}
      </nav>

      <h2 className="mt-4 text-lg font-semibold">{periodo.titulo}</h2>

      {periodo.tipo === "rango" ? (
        // Formulario GET: las fechas se vuelven parte de la dirección.
        <form className="mt-2 flex flex-wrap items-end gap-2 text-sm">
          <input type="hidden" name="periodo" value="rango" />
          <label>
            Desde
            <input type="date" name="desde" defaultValue={periodo.desde} className={`${estiloCampo} ml-1`} />
          </label>
          <label>
            Hasta
            <input type="date" name="hasta" defaultValue={periodo.hasta} className={`${estiloCampo} ml-1`} />
          </label>
          <button className={estiloBoton}>Ver</button>
        </form>
      ) : (
        <div className="mt-2 flex gap-2 text-sm">
          <Link href={`/panel/reportes?${parametrosDe(periodo, periodo.anterior!)}`} className={estiloBoton}>
            ← Anterior
          </Link>
          {periodo.siguiente && (
            <Link href={`/panel/reportes?${parametrosDe(periodo, periodo.siguiente)}`} className={estiloBoton}>
              Siguiente →
            </Link>
          )}
        </div>
      )}

      {/* Los números grandes */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Cifra
          titulo="Total vendido"
          valor={formatoPesos(t.total)}
          detalle={cambio ? `${cambio} frente a ${reporte.comparacion!.titulo}` : `${t.cortes} servicio(s)`}
        />
        <Cifra titulo="Comisiones" valor={formatoPesos(t.comision)} />
        <Cifra titulo="Gastos" valor={formatoPesos(x.gastos)} />
        <Cifra titulo="Ganancia" valor={formatoPesos(reporte.ganancia)} resaltar />
      </div>

      {/* Cómo entró la plata y las cuentas paso a paso */}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-borde bg-tarjeta p-4 text-sm">
          <h2 className="font-semibold">Cómo entró la plata</h2>
          <div className="mt-2 divide-y divide-borde">
            <p className={fila}><span>Efectivo</span><strong>{formatoPesos(x.efectivo)}</strong></p>
            <p className={fila}><span>Transferencia (incluye anticipos)</span><strong>{formatoPesos(x.transferencia)}</strong></p>
            <p className={fila}><span>Tarjeta</span><strong>{formatoPesos(x.tarjeta)}</strong></p>
          </div>
        </div>
        <div className="rounded-xl border border-borde bg-tarjeta p-4 text-sm">
          <h2 className="font-semibold">Las cuentas</h2>
          <div className="mt-2 divide-y divide-borde">
            <p className={fila}><span>Total vendido</span><span>{formatoPesos(t.total)}</span></p>
            <p className={fila}><span>− Comisiones de barberos</span><span>{formatoPesos(t.comision)}</span></p>
            <p className={fila}><span>− Gastos del negocio</span><span>{formatoPesos(x.gastos)}</span></p>
            <p className={fila}><strong>= Ganancia</strong><strong>{formatoPesos(reporte.ganancia)}</strong></p>
          </div>
          {x.vales > 0 && (
            <p className="mt-2 text-xs text-suave">
              Vales entregados: {formatoPesos(x.vales)}. No cambian la ganancia: se descuentan del pago del barbero.
            </p>
          )}
        </div>
      </div>

      {/* Citas que no dejaron plata */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        <Pequena titulo="No vinieron" valor={x.no_vino} />
        <Pequena titulo="Canceladas" valor={x.canceladas} />
        <Pequena titulo="Cortes gratis" valor={x.gratis} />
      </div>
      {x.anticipos_quedados > 0 && (
        <p className="mt-2 text-xs text-suave">
          Anticipos de citas que no vinieron o cancelaron: {formatoPesos(x.anticipos_quedados)}. Esa plata entró por
          transferencia y no está sumada en el total vendido.
        </p>
      )}
      {PRODUCTOS_ACTIVOS && (
        <p className="mt-2 text-xs text-suave">
          Servicios {formatoPesos(t.servicios)} · Productos {formatoPesos(t.productos)}. La comisión se
          calcula solo sobre los servicios; los productos quedan para el negocio.
        </p>
      )}

      {/* Cada barbero */}
      <h2 className="mt-6 font-semibold">Por barbero</h2>
      <ul className="mt-2 space-y-2">
        {reporte.barberos.map((b) => (
          <li key={b.id} className="rounded-xl border border-borde bg-tarjeta p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-semibold">{b.nombre}</p>
              <p className="font-semibold">{formatoPesos(b.total)}</p>
            </div>
            <p className="text-sm text-suave">
              {b.cortes} servicio(s) · {formatoPesos(b.servicios)}
              {PRODUCTOS_ACTIVOS && ` · productos ${formatoPesos(b.productos)}`}
            </p>
            <p className="mt-2 flex justify-between text-sm">
              <span>Comisión {b.porcentaje}%</span>
              <strong>{formatoPesos(b.comision)}</strong>
            </p>
            <p className="mt-1 flex justify-between text-sm">
              <span>Para el negocio</span>
              <strong>{formatoPesos(b.negocio)}</strong>
            </p>
          </li>
        ))}
      </ul>

      {/* Día por día, con una barra para comparar */}
      {reporte.dias.length > 1 && (
        <>
          <h2 className="mt-6 font-semibold">Día por día</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {reporte.dias.map((d) => {
              const p = partesDeFecha(d.dia);
              return (
                <li key={d.dia} className="grid grid-cols-[4.5rem_1fr_6.5rem] items-center gap-2">
                  <span className="capitalize">
                    {p.diaSemana} {p.dia}
                  </span>
                  <span className="h-3 rounded bg-white/10">
                    <span
                      className="block h-3 rounded bg-ya"
                      style={{ width: `${(d.total / maximoDia) * 100}%` }}
                    />
                  </span>
                  <span className="text-right">
                    {formatoPesos(d.total)}
                    <span className="block text-xs text-suave">{d.cortes} servicio(s)</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {/* Sacar el reporte de la app */}
      <div className="mt-6 flex flex-wrap gap-2">
        <a
          href={enlaceCompartirWhatsApp(reporteEnTexto(periodo, reporte))}
          className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white"
        >
          Compartir por WhatsApp
        </a>
        <a href={`/panel/reportes/descargar?${parametrosDe(periodo)}`} className={`${estiloBoton} py-3 font-semibold`}>
          Descargar para Excel
        </a>
      </div>
      <p className="mt-3 text-xs text-suave">
        Aquí la comisión usa el % que tiene hoy cada barbero (se cambia en Barberos). Para pagarles y dejar las
        cuentas fijas, usa el Cierre de caja.
      </p>
    </section>
  );
}

function Pequena({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="rounded-xl border border-borde p-2">
      <p className="text-lg font-bold">{valor}</p>
      <p className="text-xs text-suave">{titulo}</p>
    </div>
  );
}

function Cifra({
  titulo,
  valor,
  detalle,
  resaltar,
}: {
  titulo: string;
  valor: string;
  detalle?: string;
  resaltar?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-3 ${
        resaltar
          ? "bg-ya text-ty"
          : "border border-borde"
      }`}
    >
      <p className={`text-xs ${resaltar ? "text-ty/60" : "text-suave"}`}>{titulo}</p>
      <p className="text-lg font-bold">{valor}</p>
      {detalle && <p className={`text-xs ${resaltar ? "text-ty/60" : "text-suave"}`}>{detalle}</p>}
    </div>
  );
}
