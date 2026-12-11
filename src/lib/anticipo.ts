// El anticipo que piden algunas barberías al reservar (ver 0021_anticipo_y_mis_citas.sql).
export type EstadoAnticipo = "pendiente" | "por_revisar" | "aprobado" | "rechazado";

// Minutos que tiene el cliente para subir el comprobante (igual que en la base de datos).
export const MINUTOS_PARA_PAGAR = 30;

export const nombreAnticipo: Record<EstadoAnticipo, string> = {
  pendiente: "Esperando pago",
  por_revisar: "Comprobante por revisar",
  aprobado: "Pago recibido",
  rechazado: "Comprobante rechazado",
};

export const colorAnticipo: Record<EstadoAnticipo, string> = {
  pendiente: "bg-amber-950/60 text-amber-200",
  por_revisar: "bg-sky-950/60 text-sky-200",
  aprobado: "bg-emerald-950/60 text-emerald-200",
  rechazado: "bg-red-950/60 text-red-200",
};
