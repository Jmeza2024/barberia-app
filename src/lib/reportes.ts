// Arma el reporte de un periodo: lo que vendió cada barbero, su comisión y
// lo que queda para el negocio. Lo usan la página de reportes y la descarga.
//
// Regla de comisión: la comisión es un porcentaje de los SERVICIOS (cortes)
// del barbero. Los productos no pagan comisión: quedan para el negocio.
import type { crearClienteServidor } from "./supabase/server";
import { leerPeriodo, type Periodo } from "./periodos";
import { formatoPesos, hoyEnBogota, sumarDias } from "./formato";

export type FilaBarbero = {
  id: string;
  nombre: string;
  porcentaje: number;
  cortes: number;
  servicios: number;
  productos: number;
  total: number;
  comision: number;
  negocio: number; // lo que deja este barbero al negocio: total − comisión
};

// Lo que completa las cuentas: cómo entró la plata, los gastos y las citas perdidas.
export type Extra = {
  efectivo: number;
  transferencia: number;
  tarjeta: number;
  gastos: number;
  vales: number;
  no_vino: number;
  canceladas: number;
  gratis: number;
  anticipos_quedados: number;
};

export type Reporte = {
  barberos: FilaBarbero[];
  dias: { dia: string; cortes: number; total: number }[];
  totales: { cortes: number; servicios: number; productos: number; total: number; comision: number; negocio: number };
  extra: Extra;
  ganancia: number; // para el negocio − gastos
  // El mismo tramo del periodo anterior (si la semana va en miércoles, de lunes a miércoles).
  comparacion: { total: number; titulo: string } | null;
};

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>;

export async function armarReporte(supabase: Cliente, periodo: Periodo): Promise<Reporte> {
  const rango = { p_desde: periodo.desde, p_hasta: periodo.hasta };
  const tramo = tramoAnterior(periodo);
  const [
    { data: filas, error: errorFilas },
    { data: dias, error: errorDias },
    { data: extras, error: errorExtra },
    { data: antes },
  ] = await Promise.all([
    supabase.rpc("reporte_por_barbero", rango),
    supabase.rpc("reporte_por_dia", rango),
    supabase.rpc("reporte_extra", rango),
    tramo
      ? supabase.rpc("reporte_por_dia", { p_desde: tramo.desde, p_hasta: tramo.hasta })
      : Promise.resolve({ data: null }),
  ]);
  // Mejor un error claro que un reporte en ceros que parezca real.
  // Lo más común: falta correr una migración en Supabase (0005 o 0032).
  const error = errorFilas ?? errorDias ?? errorExtra;
  if (error) throw new Error(`No se pudo armar el reporte: ${error.message}`);

  // Postgres manda los números grandes como texto: Number(...) los convierte.
  const barberos: FilaBarbero[] = (filas ?? []).map((f: Record<string, unknown>) => {
    const servicios = Number(f.servicios);
    const total = Number(f.total);
    const porcentaje = Number(f.porcentaje_comision);
    const comision = Math.round((servicios * porcentaje) / 100);
    return {
      id: String(f.estilista_id),
      nombre: String(f.nombre),
      porcentaje,
      cortes: Number(f.cortes),
      servicios,
      productos: Number(f.productos),
      total,
      comision,
      negocio: total - comision,
    };
  });

  const sumar = (campo: keyof Omit<FilaBarbero, "id" | "nombre" | "porcentaje">) =>
    barberos.reduce((suma, b) => suma + b[campo], 0);

  const e = ((extras as Record<string, unknown>[] | null)?.[0] ?? {}) as Record<string, unknown>;
  const extra: Extra = {
    efectivo: Number(e.efectivo ?? 0),
    transferencia: Number(e.transferencia ?? 0),
    tarjeta: Number(e.tarjeta ?? 0),
    gastos: Number(e.gastos ?? 0),
    vales: Number(e.vales ?? 0),
    no_vino: Number(e.no_vino ?? 0),
    canceladas: Number(e.canceladas ?? 0),
    gratis: Number(e.gratis ?? 0),
    anticipos_quedados: Number(e.anticipos_quedados ?? 0),
  };
  const negocio = barberos.reduce((s, b) => s + b.negocio, 0);

  return {
    extra,
    ganancia: negocio - extra.gastos,
    comparacion: tramo
      ? {
          total: ((antes as Record<string, unknown>[] | null) ?? []).reduce((s, d) => s + Number(d.total), 0),
          titulo: tramo.titulo,
        }
      : null,
    barberos,
    dias: (dias ?? []).map((d: Record<string, unknown>) => ({
      dia: String(d.dia),
      cortes: Number(d.cortes),
      total: Number(d.total),
    })),
    totales: {
      cortes: sumar("cortes"),
      servicios: sumar("servicios"),
      productos: sumar("productos"),
      total: sumar("total"),
      comision: sumar("comision"),
      negocio: sumar("negocio"),
    },
  };
}

// El periodo anterior, cortado hasta el mismo día que va el actual, para
// comparar parejo. En "Fechas" (rango a mano) no se compara.
function tramoAnterior(periodo: Periodo) {
  if (!periodo.anterior) return null;
  const previo = leerPeriodo({ periodo: periodo.tipo, fecha: periodo.anterior });
  const hoy = hoyEnBogota();
  const finActual = periodo.hasta < hoy ? periodo.hasta : hoy;
  const diasCorridos = Math.round((Date.parse(finActual) - Date.parse(periodo.desde)) / 86_400_000);
  const hastaPrevio = sumarDias(previo.desde, diasCorridos);
  const completo = hastaPrevio >= previo.hasta;
  return {
    desde: previo.desde,
    hasta: completo ? previo.hasta : hastaPrevio,
    titulo: periodo.tipo === "dia" ? "el día anterior" : completo ? "el periodo anterior" : "el mismo tramo del periodo anterior",
  };
}

// "+12 %" o "−5 %" frente al periodo anterior. Sin ventas antes, no se compara.
export function variacion(actual: number, antes: number) {
  if (antes <= 0) return null;
  const p = Math.round(((actual - antes) / antes) * 100);
  return p >= 0 ? `+${p} %` : `−${Math.abs(p)} %`;
}

// El reporte en texto, para enviarlo por WhatsApp.
export function reporteEnTexto(periodo: Periodo, reporte: Reporte) {
  const t = reporte.totales;
  const lineas = [
    `*Reporte: ${periodo.titulo}*`,
    `Servicios atendidos: ${t.cortes}`,
    `Total vendido: ${formatoPesos(t.total)}`,
    `Efectivo ${formatoPesos(reporte.extra.efectivo)} · Transferencia ${formatoPesos(reporte.extra.transferencia)} · Tarjeta ${formatoPesos(reporte.extra.tarjeta)}`,
    `Comisiones: ${formatoPesos(t.comision)}`,
    `Gastos: ${formatoPesos(reporte.extra.gastos)}`,
    `*Ganancia: ${formatoPesos(reporte.ganancia)}*`,
    `No vinieron: ${reporte.extra.no_vino} · Cortes gratis: ${reporte.extra.gratis}`,
    "",
    ...reporte.barberos
      .filter((b) => b.total > 0)
      .map(
        (b) =>
          `${b.nombre}: ${b.cortes} servicios, vendió ${formatoPesos(b.servicios)}, comisión ${b.porcentaje}% = ${formatoPesos(b.comision)}`,
      ),
  ];
  return lineas.join("\n");
}
