// Cierre de caja: lo que falta por cerrar, los cierres guardados y el texto
// para mandarle a cada barbero su liquidación por WhatsApp.
import type { crearClienteServidor } from "./supabase/server";
import { formatoFechaLarga, formatoHora, formatoPesos } from "./formato";

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>;

export type Liquidacion = {
  id: string; // en lo pendiente es el id del barbero
  estilista_id: string;
  nombre: string;
  porcentaje: number;
  cortes: number;
  servicios: number;
  productos: number;
  total: number;
  comision: number;
  vales: number;
  a_pagar: number;
  pagado_en: string | null;
};

export type Cierre = {
  id: string;
  desde: string | null;
  hasta: string;
  cortes: number;
  servicios: number;
  productos: number;
  total: number;
  comisiones: number;
  vales: number;
  gastos: number;
  ganancia: number;
  efectivo: number;
  transferencia: number;
  tarjeta: number;
  efectivo_contado: number | null;
};

export const columnasCierre =
  "id, desde, hasta, cortes, servicios, productos, total, comisiones, vales, gastos, ganancia, efectivo, transferencia, tarjeta, efectivo_contado";

// Postgres manda los números como texto: los paso a número.
export function aNumeros<T extends Record<string, unknown>>(fila: T, campos: (keyof T)[]): T {
  const copia = { ...fila };
  for (const c of campos) copia[c] = Number(copia[c]) as T[keyof T];
  return copia;
}

export function leerCierre(fila: Record<string, unknown>): Cierre {
  const contado = fila.efectivo_contado;
  const cierre = aNumeros(fila as Cierre, [
    "efectivo",
    "transferencia",
    "tarjeta",
    "cortes",
    "servicios",
    "productos",
    "total",
    "comisiones",
    "vales",
    "gastos",
    "ganancia",
  ]);
  return { ...cierre, efectivo_contado: contado == null ? null : Number(contado) };
}

export function leerLiquidacion(fila: Record<string, unknown>): Liquidacion {
  return aNumeros(fila as Liquidacion, [
    "porcentaje",
    "cortes",
    "servicios",
    "productos",
    "total",
    "comision",
    "vales",
    "a_pagar",
  ]);
}

// Lo vendido desde el último cierre, por barbero, con la comisión de hoy.
export async function leerPendiente(supabase: Cliente, desde: string | null): Promise<Liquidacion[]> {
  const { data, error } = await supabase.rpc("pendiente_por_barbero", { p_desde: desde });
  if (error) throw new Error(`No se pudo leer lo pendiente: ${error.message}`);
  return (data ?? []).map((f: Record<string, unknown>): Liquidacion => {
    const servicios = Number(f.servicios);
    const porcentaje = Number(f.porcentaje_comision);
    const vales = Number(f.vales);
    const comision = Math.round((servicios * porcentaje) / 100);
    return {
      id: String(f.estilista_id),
      estilista_id: String(f.estilista_id),
      nombre: String(f.nombre),
      porcentaje,
      cortes: Number(f.cortes),
      servicios,
      productos: Number(f.productos),
      total: Number(f.total),
      comision,
      vales,
      a_pagar: comision - vales,
      pagado_en: null,
    };
  });
}

export function periodoDelCierre(c: Pick<Cierre, "desde" | "hasta">) {
  const momento = (f: string) => `${formatoFechaLarga(f).toLowerCase()}, ${formatoHora(f)}`;
  return c.desde ? `Del ${momento(c.desde)} al ${momento(c.hasta)}` : `Hasta el ${momento(c.hasta)}`;
}

// Lo que se le manda a un barbero por WhatsApp.
export function liquidacionEnTexto(cierre: Pick<Cierre, "desde" | "hasta">, l: Liquidacion) {
  const lineas = [
    `*Liquidación de ${l.nombre}*`,
    periodoDelCierre(cierre),
    "",
    `Servicios atendidos: ${l.cortes}`,
    `Servicios: ${formatoPesos(l.servicios)}`,
    `Comisión ${l.porcentaje}%: ${formatoPesos(l.comision)}`,
  ];
  if (l.vales > 0) lineas.push(`Vales: −${formatoPesos(l.vales)}`);
  lineas.push(`*Te toca: ${formatoPesos(l.a_pagar)}*`);
  return lineas.join("\n");
}

// El resumen del cierre completo, para el dueño.
export function cierreEnTexto(c: Cierre, liquidaciones: Liquidacion[]) {
  return [
    `*Cierre de caja*`,
    periodoDelCierre(c),
    "",
    `Servicios atendidos: ${c.cortes}`,
    `Total vendido: ${formatoPesos(c.total)}`,
    `Efectivo ${formatoPesos(c.efectivo)} · Transferencia ${formatoPesos(c.transferencia)} · Tarjeta ${formatoPesos(c.tarjeta)}`,
    `Efectivo que debía haber en caja: ${formatoPesos(c.efectivo - c.vales - c.gastos)}`,
    ...(c.efectivo_contado != null ? [`Efectivo contado: ${formatoPesos(c.efectivo_contado)}`] : []),
    `Comisiones: ${formatoPesos(c.comisiones)}`,
    `Gastos: ${formatoPesos(c.gastos)}`,
    `*Ganancia: ${formatoPesos(c.ganancia)}*`,
    "",
    ...liquidaciones.map((l) => `${l.nombre}: ${l.cortes} servicios, le toca ${formatoPesos(l.a_pagar)}`),
  ].join("\n");
}
