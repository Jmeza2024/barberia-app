// Cuántos días le quedan a una barbería para pagar la mensualidad.
import { formatoFechaLarga, hoyEnBogota, sumarDias } from "./formato";

// El aviso empieza a salir este número de días antes de la fecha.
export const DIAS_DE_AVISO = 3;

// Días entre hoy y la fecha de pago: 0 = vence hoy, negativo = ya venció.
export function diasParaPagar(pagadoHasta: string | null) {
  if (!pagadoHasta) return null;
  const hoy = Date.parse(`${hoyEnBogota()}T12:00:00Z`);
  const fecha = Date.parse(`${pagadoHasta}T12:00:00Z`);
  return Math.round((fecha - hoy) / 86_400_000);
}

// "2026-12-10" -> "Jueves, 10 de diciembre"
export function fechaBonita(fecha: string) {
  return formatoFechaLarga(`${fecha}T12:00:00-05:00`);
}

// El día en que se suspende si no paga: el siguiente a la fecha de pago.
export function diaDeSuspension(pagadoHasta: string) {
  return fechaBonita(sumarDias(pagadoHasta, 1));
}
