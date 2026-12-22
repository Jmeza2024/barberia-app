// /panel/reportes/descargar: el mismo reporte como archivo CSV, que se abre
// en Excel o Google Sheets. Un "route handler" devuelve un archivo en vez
// de una página.
import { exigirDueno } from "@/lib/sesion";
import { leerPeriodo } from "@/lib/periodos";
import { armarReporte } from "@/lib/reportes";

export async function GET(request: Request) {
  const { supabase } = await exigirDueno();
  const parametros = Object.fromEntries(new URL(request.url).searchParams);
  const periodo = leerPeriodo(parametros);
  const reporte = await armarReporte(supabase, periodo);

  // Una celda con comas o comillas va entre comillas.
  const celda = (valor: string | number) => {
    const texto = String(valor);
    return /[",;\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const fila = (...valores: (string | number)[]) => valores.map(celda).join(",");
  const t = reporte.totales;
  const x = reporte.extra;

  const lineas = [
    fila(`Reporte: ${periodo.titulo}`),
    fila("Barbero", "Servicios atendidos", "Valor servicios", "Productos", "Total vendido", "% comisión", "Comisión", "Para el negocio"),
    ...reporte.barberos.map((b) =>
      fila(b.nombre, b.cortes, b.servicios, b.productos, b.total, b.porcentaje, b.comision, b.negocio),
    ),
    fila("TOTAL", t.cortes, t.servicios, t.productos, t.total, "", t.comision, t.negocio),
    "",
    fila("Cómo entró la plata", "Valor"),
    fila("Efectivo", x.efectivo),
    fila("Transferencia (incluye anticipos)", x.transferencia),
    fila("Tarjeta", x.tarjeta),
    "",
    fila("Cuentas", "Valor"),
    fila("Total vendido", t.total),
    fila("Comisiones", t.comision),
    fila("Gastos", x.gastos),
    fila("Ganancia", reporte.ganancia),
    fila("Vales entregados", x.vales),
    fila("Anticipos de citas que no vinieron o cancelaron", x.anticipos_quedados),
    "",
    fila("Citas", "Cantidad"),
    fila("No vinieron", x.no_vino),
    fila("Canceladas", x.canceladas),
    fila("Cortes gratis", x.gratis),
    "",
    fila("Día", "Servicios atendidos", "Total vendido"),
    ...reporte.dias.map((d) => fila(d.dia, d.cortes, d.total)),
  ];

  // "﻿" al inicio le avisa a Excel que el archivo tiene tildes (UTF-8).
  return new Response("﻿" + lineas.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reporte-${periodo.desde}-a-${periodo.hasta}.csv"`,
    },
  });
}
