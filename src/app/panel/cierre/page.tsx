// Página /panel/cierre: solo el dueño. Lo vendido desde el último cierre,
// lo que le toca a cada barbero, los vales y gastos, y el botón para cerrar.
import FormConfirmar from "@/components/FormConfirmar";
import BotonConfirmar from "@/components/BotonConfirmar";
import Link from "next/link";
import { exigirDueno } from "@/lib/sesion";
import { formatoFechaLarga, formatoHora, formatoPesos, hoyEnBogota } from "@/lib/formato";
import { columnasCierre, leerCierre, leerPendiente } from "@/lib/cierres";
import CuadreCaja from "@/components/CuadreCaja";
import { agregarGasto, agregarVale, borrarGasto, borrarVale, cerrarVentas } from "./acciones";

const estiloCampo = "rounded-lg border border-borde bg-transparent p-2 text-sm";
const estiloBoton = "rounded-lg border border-borde px-3 py-2 text-sm";

type Vale = { id: string; monto: number; nota: string | null; creado_en: string; estilistas: { nombre: string } | null };
type Gasto = { id: string; concepto: string; monto: number; creado_en: string };

export default async function PaginaCierre({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; error?: string }>;
}) {
  const { supabase } = await exigirDueno();
  const parametros = await searchParams;

  const { data: ultimos } = await supabase
    .from("cierres")
    .select(columnasCierre)
    .order("hasta", { ascending: false })
    .limit(12);
  const cierres = (ultimos ?? []).map(leerCierre);
  const primeraVez = cierres.length === 0;

  // La primera vez el dueño elige desde qué día cuenta. Por defecto, el 1 del mes.
  const hoy = hoyEnBogota();
  const desde = primeraVez
    ? /^\d{4}-\d{2}-\d{2}$/.test(parametros.desde ?? "")
      ? parametros.desde!
      : `${hoy.slice(0, 8)}01`
    : null;

  const [
    barberos,
    { data: vales },
    { data: gastos },
    { data: equipo },
    { data: sinPagar },
    { data: pagos },
    { data: masVieja },
  ] = await Promise.all([
    leerPendiente(supabase, desde),
    supabase
      .from("vales")
      .select("id, monto, nota, creado_en, estilistas(nombre)")
      .is("cierre_id", null)
      .order("creado_en")
      .returns<Vale[]>(),
    supabase.from("gastos").select("id, concepto, monto, creado_en").is("cierre_id", null).order("creado_en").returns<Gasto[]>(),
    supabase.from("estilistas").select("id, nombre").eq("activo", true).order("nombre"),
    supabase.from("cierre_barberos").select("cierre_id").is("pagado_en", null).gt("a_pagar", 0),
    supabase.rpc("pagos_pendientes", { p_desde: desde }),
    // La venta sin cerrar más vieja, para avisar si las cuentas se están acumulando.
    supabase.from("ventas").select("fecha_hora").is("cierre_id", null).order("fecha_hora").limit(1).maybeSingle(),
  ]);
  const pago = ((pagos as Record<string, unknown>[] | null)?.[0] ?? {}) as Record<string, unknown>;
  const diasSinCerrar = masVieja
    ? Math.floor((Date.now() - Date.parse(masVieja.fecha_hora)) / 86_400_000)
    : 0;

  const total = barberos.reduce((s, b) => s + b.total, 0);
  const comisiones = barberos.reduce((s, b) => s + b.comision, 0);
  const totalVales = (vales ?? []).reduce((s, v) => s + Number(v.monto), 0);
  const totalGastos = (gastos ?? []).reduce((s, g) => s + Number(g.monto), 0);
  const ganancia = total - comisiones - totalGastos;
  const cortes = barberos.reduce((s, b) => s + b.cortes, 0);
  const porPagar = new Set((sinPagar ?? []).map((f) => f.cierre_id));
  const hayAlgo = total > 0 || totalVales > 0 || totalGastos > 0;

  return (
    <section className="max-w-2xl">
      <Link href="/panel/reportes" className="text-sm underline">
        ← Reportes
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Cierre de caja</h1>
      <p className="mt-1 text-sm text-suave">
        {primeraVez
          ? "Es tu primer cierre. Elige desde qué día quieres contar las ventas."
          : `Ventas desde el último cierre, el ${formatoFechaLarga(cierres[0].hasta).toLowerCase()} a las ${formatoHora(cierres[0].hasta)}`}
      </p>

      {diasSinCerrar >= 7 && (
        <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/40 p-4 text-sm text-amber-100">
          Hay ventas de hace {diasSinCerrar} días sin cerrar. Lo ideal es cerrar una vez por semana, el día que les
          pagas a los barberos: así cada cierre es corto y fácil de revisar.
        </p>
      )}

      {parametros.error && (
        <p className="mt-4 rounded-xl bg-red-950/60 p-4 text-sm text-red-200">{parametros.error}</p>
      )}

      {primeraVez && (
        // Formulario GET: solo cambia lo que se ve, no guarda nada.
        <form className="mt-3 flex items-end gap-2 text-sm">
          <label>
            Contar desde
            <input type="date" name="desde" max={hoy} defaultValue={desde!} className={`${estiloCampo} ml-2`} />
          </label>
          <button className={estiloBoton}>Ver</button>
        </form>
      )}

      {/* Los números grandes */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Cifra titulo="Total vendido" valor={formatoPesos(total)} detalle={`${cortes} servicio(s)`} />
        <Cifra titulo="Comisiones" valor={formatoPesos(comisiones)} />
        <Cifra titulo="Gastos" valor={formatoPesos(totalGastos)} />
        <Cifra titulo="Ganancia" valor={formatoPesos(ganancia)} resaltar />
      </div>

      <CuadreCaja
        efectivo={Number(pago.efectivo ?? 0)}
        transferencia={Number(pago.transferencia ?? 0)}
        tarjeta={Number(pago.tarjeta ?? 0)}
        vales={totalVales}
        gastos={totalGastos}
      />

      {/* Cada barbero */}
      <h2 className="mt-6 font-semibold">Lo que le toca a cada barbero</h2>
      <ul className="mt-2 space-y-2">
        {barberos.map((b) => (
          <li key={b.id} className="rounded-xl border border-borde bg-tarjeta p-4 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-base font-semibold">{b.nombre}</p>
              <p className="text-base font-bold">{formatoPesos(b.a_pagar)}</p>
            </div>
            <p className="text-suave">
              {b.cortes} servicio(s) · {formatoPesos(b.servicios)} · comisión {b.porcentaje}% ={" "}
              {formatoPesos(b.comision)}
              {b.vales > 0 && ` · vales −${formatoPesos(b.vales)}`}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-suave">
        La comisión usa el % que tiene hoy cada barbero. Al cerrar queda guardada y ya no cambia.
      </p>

      {/* Vales */}
      <h2 className="mt-6 font-semibold">Vales (plata adelantada)</h2>
      <p className="text-xs text-suave">Se le descuentan al barbero en este cierre.</p>
      <ul className="mt-2 space-y-1 text-sm">
        {(vales ?? []).map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-2 rounded-lg border border-borde px-3 py-2">
            <span>
              {v.estilistas?.nombre} · {formatoPesos(Number(v.monto))}
              {v.nota && <span className="text-suave"> · {v.nota}</span>}
            </span>
            <BotonConfirmar
              accion={borrarVale.bind(null, v.id)}
              pregunta="¿Seguro que quieres borrar este vale?"
              className="text-xs text-red-400 underline"
            >
              Borrar
            </BotonConfirmar>
          </li>
        ))}
      </ul>
      <FormConfirmar
        action={agregarVale}
        pregunta="¿Seguro que quieres anotar este vale?"
        className="mt-2 flex flex-wrap gap-2"
      >
        <select name="barbero" required defaultValue="" className={`${estiloCampo} flex-1`}>
          <option value="" disabled>
            Barbero
          </option>
          {(equipo ?? []).map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre}
            </option>
          ))}
        </select>
        <input
          name="monto"
          type="number"
          inputMode="numeric"
          min={100}
          step={100}
          required
          placeholder="Valor"
          className={`${estiloCampo} w-28`}
        />
        <input name="nota" maxLength={120} placeholder="Nota (opcional), ej. almuerzo" className={`${estiloCampo} w-full`} />
        <button className={`${estiloBoton} w-full`}>Anotar vale</button>
      </FormConfirmar>

      {/* Gastos */}
      <h2 className="mt-6 font-semibold">Gastos del negocio</h2>
      <p className="text-xs text-suave">Arriendo, luz, agua, productos, aseo... Se restan de la ganancia.</p>
      <ul className="mt-2 space-y-1 text-sm">
        {(gastos ?? []).map((g) => (
          <li key={g.id} className="flex items-center justify-between gap-2 rounded-lg border border-borde px-3 py-2">
            <span>
              {g.concepto} · {formatoPesos(Number(g.monto))}
            </span>
            <BotonConfirmar
              accion={borrarGasto.bind(null, g.id)}
              pregunta="¿Seguro que quieres borrar este gasto?"
              className="text-xs text-red-400 underline"
            >
              Borrar
            </BotonConfirmar>
          </li>
        ))}
      </ul>
      <FormConfirmar
        action={agregarGasto}
        pregunta="¿Seguro que quieres anotar este gasto?"
        className="mt-2 flex flex-wrap gap-2"
      >
        <input
          name="concepto"
          required
          maxLength={80}
          placeholder="En qué, ej. Arriendo"
          className={`${estiloCampo} min-w-0 flex-1`}
        />
        <input
          name="monto"
          type="number"
          inputMode="numeric"
          min={100}
          step={100}
          required
          placeholder="Valor"
          className={`${estiloCampo} w-28`}
        />
        <button className={`${estiloBoton} w-full`}>Anotar gasto</button>
      </FormConfirmar>

      {/* Cerrar */}
      <FormConfirmar
        action={cerrarVentas}
        pregunta={`¿Seguro que quieres cerrar las ventas? Total ${formatoPesos(total)}, comisiones ${formatoPesos(comisiones)}. Después ya no se podrán cambiar.`}
        className="mt-8 rounded-xl border border-borde bg-tarjeta p-4"
      >
        {desde && <input type="hidden" name="desde" value={desde} />}
        <h2 className="font-semibold">Cerrar ventas</h2>
        <p className="mt-1 text-sm text-suave">
          Guarda lo de arriba como un cierre. Las ventas, vales y gastos quedan fijos para que nadie mueva las
          cuentas. Después le marcas a cada barbero cuando le pagues.
        </p>
        <label className="mt-3 block text-sm">
          Efectivo que contaste en la caja (opcional)
          <input
            name="contado"
            type="number"
            inputMode="numeric"
            min={0}
            step={50}
            placeholder={`Debe haber ${formatoPesos(Number(pago.efectivo ?? 0) - totalVales - totalGastos)}`}
            className={`${estiloCampo} mt-1 w-full`}
          />
        </label>
        <p className="mt-1 text-xs text-suave">Si lo escribes, el cierre te dice si la caja cuadra, sobra o falta plata.</p>
        <button
          disabled={!hayAlgo}
          className="mt-3 w-full rounded-xl boton-plata px-4 py-3 font-semibold text-ty disabled:opacity-40"
        >
          Cerrar ventas ahora
        </button>
        {!hayAlgo && <p className="mt-2 text-center text-xs text-suave">Todavía no hay nada para cerrar.</p>}
      </FormConfirmar>

      {/* Historial */}
      {!primeraVez && (
        <>
          <h2 className="mt-8 font-semibold">Cierres anteriores</h2>
          <ul className="mt-2 space-y-2">
            {cierres.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/panel/cierre/${c.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-borde bg-tarjeta p-4 text-sm"
                >
                  <span>
                    <span className="block font-semibold">{formatoFechaLarga(c.hasta)}</span>
                    <span className="text-suave">
                      {c.cortes} servicio(s) · vendido {formatoPesos(c.total)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold">{formatoPesos(c.ganancia)}</span>
                    {porPagar.has(c.id) ? (
                      <span className="text-xs text-amber-300">Falta pagar</span>
                    ) : (
                      <span className="text-xs text-emerald-400">Pagado</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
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
    <div className={`rounded-xl p-3 ${resaltar ? "bg-ya text-ty" : "border border-borde"}`}>
      <p className={`text-xs ${resaltar ? "text-ty/60" : "text-suave"}`}>{titulo}</p>
      <p className="text-lg font-bold">{valor}</p>
      {detalle && <p className="text-xs text-suave">{detalle}</p>}
    </div>
  );
}
