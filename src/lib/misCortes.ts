// "Mis cortes": lo que el celular del cliente recuerda, sin cuentas ni contraseñas.
// Todo queda guardado solo en ese celular (localStorage). Si borra los datos del
// navegador o cambia de celular, se pierde, pero sus citas siguen en la barbería.

export type CitaGuardada = { codigo: string; slug: string; barberia: string; inicio: string };
type Datos = { nombre: string; telefono: string };

const CLAVE_DATOS = "turnosya:datos";
const CLAVE_CITAS = "turnosya:citas";
const MAXIMO = 30;

// En modo incógnito o con el navegador bloqueado, localStorage puede fallar: no pasa nada.
function leer<T>(clave: string, vacio: T): T {
  try {
    const texto = window.localStorage.getItem(clave);
    return texto ? (JSON.parse(texto) as T) : vacio;
  } catch {
    return vacio;
  }
}

function escribir(clave: string, valor: unknown) {
  try {
    window.localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin espacio o bloqueado: seguimos sin recordar.
  }
}

export function datosGuardados(): Datos | null {
  const d = leer<Datos | null>(CLAVE_DATOS, null);
  return d && typeof d.nombre === "string" && typeof d.telefono === "string" ? d : null;
}

export function guardarDatos(datos: Datos) {
  escribir(CLAVE_DATOS, datos);
}

export function citasGuardadas(): CitaGuardada[] {
  const lista = leer<CitaGuardada[]>(CLAVE_CITAS, []);
  return Array.isArray(lista) ? lista.filter((c) => c && typeof c.codigo === "string") : [];
}

export function guardarCita(cita: CitaGuardada) {
  const lista = citasGuardadas().filter((c) => c.codigo !== cita.codigo);
  escribir(CLAVE_CITAS, [cita, ...lista].slice(0, MAXIMO));
}

export function olvidarTodo() {
  try {
    window.localStorage.removeItem(CLAVE_DATOS);
    window.localStorage.removeItem(CLAVE_CITAS);
  } catch {}
}
