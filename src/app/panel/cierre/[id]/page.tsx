// Página /panel/cierre/[id]: un cierre guardado. Lo que le tocó a cada
// barbero, marcar cuando se le pagó y mandarle su liquidación por WhatsApp.
import BotonConfirmar from "@/components/BotonConfirmar";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirDueno } from "@/lib/sesion";
import { enlaceCompartirWhatsApp, formatoFechaLarga, formatoHora, formatoPesos } from "@/lib/formato";
import {
  cierreEnTexto,
  columnasCierre,
  leerCierre,
  leerLiquidacion,
  liquidacionEnTexto,
  periodoDelCierre,
} from "@/lib/cierres";
import { marcarPagado } from "../acciones";
import CuadreCaja from "@/components/CuadreCaja";

export default async function PaginaUnCierre({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string; error?: string }>;
}) {
  const { id } = await params;
  const { aviso, error } = await searchParams;
  const { supabase } = await exigirDueno();

  const [{ data: fila }, { data: filas }, { data: vales }, { data: gastos }] = await Promise.all([
    supabase.from("cierres").select(columnasCierre).eq("id", id).maybeSingle(),
    supabase
      .from("cierre_barberos")
      .select("id, estilista_id, nombre, porcentaje, cortes, servicios, productos, total, comision, vales, a_pagar, pagado_en")
      .eq("cierre_id", id)
      .order("total", { ascending: false }),
    supabase.from("vales").select("id, monto, nota, estilistas(nombre)").eq("cierre_id", id).order("creado_en"),
    supabase.from("gastos").select("id, concepto, monto").eq("cierre_id", id).order("creado_en"),
  ]);
  if (!fila) notFound();

  const cierre = leerCierre(fila);
  const liquidaciones = (filas ?? []).map(leerLiquidacion);

  return (
    <section className="max-w-2xl">
      <Link href="/panel/cierre" className="text-sm underline">
        ← Cierre de caja
      </Link>
      <h1 className="mt-2 text-2xl font-bold">
        Cierre del {formatoFechaLarga(cierre.hasta)}, {formatoHora(cierre.hasta)}
      </h1>
      <p className="mt-1 text-sm text-suave">{periodoDelCierre(cierre)}</p>

      {aviso === "cerrado" && (
        <p className="mt-4 rounded-xl bg-emerald-950/60 p-4 text-sm text-emerald-200">
          Ventas cerradas. Ahora márcale a cada barbero cuando le pagues.
        </p>
      )}
      {error && <p className="mt-4 rounded-xl bg-red-950/60 p-4 text-sm text-red-200">{error}</p>}

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Cifra titulo="Total vendido" valor={formatoPesos(cierre.total)} detalle={`${cierre.cortes} servicio(s)`} />
        <Cifra titulo="Comisiones" valor={formatoPesos(cierre.comisiones)} />
        <Cifra titulo="Gastos" valor={formatoPesos(cierre.gastos)} />
        <Cifra titulo="Ganancia" valor={formatoPesos(cierre.ganancia)} resaltar />
      </div>

      <CuadreCaja
        efectivo={cierre.efectivo}
        transferencia={cierre.transferencia}
        tarjeta={cierre.tarjeta}
        vales={cierre.vales}
        gastos={cierre.gastos}
        contado={cierre.efectivo_contado}
      />

      <h2 className="mt-6 font-semibold">Pago a cada barbero</h2>
      <ul className="mt-2 space-y-2">
        {liquidaciones.map((l) => (
          <li key={l.id} className="rounded-xl border border-borde bg-tarjeta p-4 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-base font-semibold">{l.nombre}</p>
              <p className="text-base font-bold">{formatoPesos(l.a_pagar)}</p>
            </div>
            <p className="text-suave">
              {l.cortes} servicio(s) · {formatoPesos(l.servicios)} · comisión {l.porcentaje}% ={" "}
              {formatoPesos(l.comision)}
              {l.vales > 0 && ` · vales −${formatoPesos(l.vales)}`}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {l.pagado_en ? (
                <>
                  <span className="font-semibold text-emerald-400">
                    ✓ Pagado el {formatoFechaLarga(l.pagado_en)}
                  </span>
                  <BotonConfirmar
                    accion={marcarPagado.bind(null, cierre.id, l.id, false)}
                    pregunta={`¿Seguro que quieres quitar el pago de ${l.nombre}?`}
                    className="text-xs text-suave underline"
                  >
                    Deshacer
                  </BotonConfirmar>
                </>
              ) : (
                <BotonConfirmar
                  accion={marcarPagado.bind(null, cierre.id, l.id, true)}
                  pregunta={`¿Seguro que ya le pagaste ${formatoPesos(l.a_pagar)} a ${l.nombre}?`}
                  className="rounded-lg boton-plata px-4 py-2 font-semibold text-ty"
                >
                  Marcar pagado
                </BotonConfirmar>
              )}
              <a
                href={enlaceCompartirWhatsApp(liquidacionEnTexto(cierre, l))}
                className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white"
              >
                Mandar por WhatsApp
              </a>
            </div>
          </li>
        ))}
      </ul>

      {!!vales?.length && (
        <>
          <h2 className="mt-6 font-semibold">Vales descontados</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {vales.map((v) => {
              const barbero = v.estilistas as unknown as { nombre: string } | null;
              return (
                <li key={v.id} className="rounded-lg border border-borde px-3 py-2">
                  {barbero?.nombre} · {formatoPesos(Number(v.monto))}
                  {v.nota && <span className="text-suave"> · {v.nota}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {!!gastos?.length && (
        <>
          <h2 className="mt-6 font-semibold">Gastos</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {gastos.map((g) => (
              <li key={g.id} className="rounded-lg border border-borde px-3 py-2">
                {g.concepto} · {formatoPesos(Number(g.monto))}
              </li>
            ))}
          </ul>
        </>
      )}

      <a
        href={enlaceCompartirWhatsApp(cierreEnTexto(cierre, liquidaciones))}
        className="mt-6 inline-block rounded-xl border border-borde px-4 py-3 text-sm font-semibold"
      >
        Compartir el cierre por WhatsApp
      </a>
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
