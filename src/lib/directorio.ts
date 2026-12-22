// Las barberías del directorio de TurnosYa (página principal y barrios).
import "server-only";
import { BARBERIA_PRINCIPAL, crearClientePublico, INTEGRADO } from "./barberia";

export type BarberiaPublica = {
  slug: string;
  nombre: string;
  logo: string | null; // dirección de la imagen, "integrado" o null
  direccion: string | null;
  telefono: string | null;
  latitud: number | null;
  longitud: number | null;
  barrio: string;
  barrio_slug: string;
  promedio: number | null;
  calificaciones: number;
  estado: "abierta" | "descanso" | "cerrada";
  abre: string | null;
  cierra: string | null;
};

// Todas las barberías activas que tienen barrio, o solo las de un barrio.
export async function cargarBarberias(barrio?: string): Promise<BarberiaPublica[]> {
  const { data } = await crearClientePublico().rpc("barberias_publicas", barrio ? { p_barrio: barrio } : {});
  type Fila = Omit<BarberiaPublica, "logo"> & { logo_url: string | null };
  return ((data as Fila[] | null) ?? []).map(({ logo_url, ...b }) => ({
    ...b,
    promedio: b.promedio === null ? null : Number(b.promedio),
    calificaciones: Number(b.calificaciones),
    // Navia trae su logo dentro de la app mientras no suba otro.
    logo: logo_url ?? (b.slug === BARBERIA_PRINCIPAL ? INTEGRADO : null),
  }));
}
