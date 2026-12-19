// Funciones para mostrar precios, fechas y horas en formato de Colombia.
// Todas las horas se muestran en la zona horaria de Bogotá, sin importar
// dónde esté el celular del cliente.

export const ZONA_HORARIA = "America/Bogota";

const pesos = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

// 20000 -> "$ 20.000"
export function formatoPesos(valor: number) {
  return pesos.format(valor);
}

// "2026-10-12T15:00:00Z" -> "10:00 a. m."
export function formatoHora(fecha: string | Date) {
  return new Date(fecha).toLocaleTimeString("es-CO", {
    timeZone: ZONA_HORARIA,
    hour: "numeric",
    minute: "2-digit",
  });
}

// Una hora sola de la base de datos, en formato de 12 horas.
// "21:00:00" -> "9 p. m."   "09:30:00" -> "9:30 a. m."
export function formatoHoraSola(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  const hora12 = h % 12 === 0 ? 12 : h % 12;
  return `${hora12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "a. m." : "p. m."}`;
}

// "2026-10-12T15:00:00Z" -> "Lunes, 12 de octubre"
export function formatoFechaLarga(fecha: string | Date) {
  const texto = new Date(fecha).toLocaleDateString("es-CO", {
    timeZone: ZONA_HORARIA,
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// La fecha de hoy en Bogotá como texto "AAAA-MM-DD".
export function hoyEnBogota() {
  return new Date().toLocaleDateString("en-CA", { timeZone: ZONA_HORARIA });
}

// Suma días a una fecha "AAAA-MM-DD" y devuelve otra en el mismo formato.
export function sumarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// "2026-10-12" -> { diaSemana: "lun", dia: "12", mes: "oct" } para los botones del calendario.
export function partesDeFecha(fecha: string) {
  const d = new Date(`${fecha}T12:00:00Z`);
  const opciones = { timeZone: "UTC" } as const;
  return {
    diaSemana: d.toLocaleDateString("es-CO", { ...opciones, weekday: "short" }),
    dia: d.toLocaleDateString("es-CO", { ...opciones, day: "numeric" }),
    mes: d.toLocaleDateString("es-CO", { ...opciones, month: "short" }),
  };
}

// Enlace para abrir un chat de WhatsApp. Si el número tiene 10 dígitos
// (celular de Colombia), le agrega el indicativo 57.
export function enlaceWhatsApp(telefono: string) {
  return `https://wa.me/${numeroInternacional(telefono)}`;
}

// "300 111 2233" -> "573001112233": solo dígitos y con el indicativo de Colombia.
export function numeroInternacional(telefono: string) {
  const digitos = telefono.replace(/\D/g, "");
  return digitos.length === 10 ? `57${digitos}` : digitos;
}

// Enlace de WhatsApp con un mensaje ya escrito, listo para enviar.
export function enlaceWhatsAppConMensaje(telefono: string, mensaje: string) {
  return `${enlaceWhatsApp(telefono)}?text=${encodeURIComponent(mensaje)}`;
}

// "2026-10-13T00:30:00Z" -> "2026-10-12" (el día en Bogotá, no en UTC).
export function fechaEnBogota(fecha: string | Date) {
  return new Date(fecha).toLocaleDateString("en-CA", { timeZone: ZONA_HORARIA });
}

// Enlace para compartir un texto por WhatsApp: la persona elige a quién enviarlo.
export function enlaceCompartirWhatsApp(texto: string) {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

// "Cómo llegar": abre Google Maps con la ruta. Con el punto exacto si la
// barbería lo tiene; si no, con la dirección escrita.
export function enlaceComoLlegar(lugar: { latitud?: number | null; longitud?: number | null; direccion?: string | null }) {
  if (lugar.latitud != null && lugar.longitud != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lugar.latitud},${lugar.longitud}`;
  }
  if (lugar.direccion) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(lugar.direccion)}`;
  return null;
}

// Enlace para llamar desde el celular.
export function enlaceLlamar(telefono: string) {
  return `tel:+${numeroInternacional(telefono)}`;
}
