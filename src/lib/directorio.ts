// Las barberías del directorio de TurnosYa (página principal y barrios).
import "server-only";
import { BARBERIA_PRINCIPAL, crearClientePublico, INTEGRADO } from "./barberia";

export type BarberiaPublica = {
  slug: string;
  nombre: string;
  logo: string | null; // dirección de la imagen, "integrado" o null
  foto: string | null; // la foto de portada (plan personalizado) o null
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
  type Fila = Omit<BarberiaPublica, "logo" | "foto"> & { logo_url: string | null; foto_url: string | null };
  return ((data as Fila[] | null) ?? []).map(({ logo_url, foto_url, ...b }) => ({
    ...b,
    promedio: b.promedio === null ? null : Number(b.promedio),
    calificaciones: Number(b.calificaciones),
    // Navia trae su logo dentro de la app mientras no suba otro.
    logo: logo_url ?? (b.slug === BARBERIA_PRINCIPAL ? INTEGRADO : null),
    // Y su foto del local, que viene dentro de la app (public/fondo-barberia.jpg).
    foto: foto_url ?? (b.slug === BARBERIA_PRINCIPAL ? "/fondo-barberia.jpg" : null),
  }));
}
