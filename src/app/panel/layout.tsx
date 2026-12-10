// Un "layout" envuelve todas las páginas de su carpeta. Este pone el menú
// del panel (abajo en el celular, arriba en pantallas grandes) y revisa
// que quien entra sea parte del equipo.
import { LogOut } from "lucide-react";
import { MarcaPequena } from "@/components/MarcaBarberia";
import { redirect } from "next/navigation";
import { esAdmin, obtenerPerfil } from "@/lib/sesion";
import { cerrarSesion } from "../ingresar/acciones";
import NavPanel from "./NavPanel";
import AvisoMensualidad from "./AvisoMensualidad";
import { diasParaPagar } from "@/lib/mensualidad";

export const dynamic = "force-dynamic";

export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  const { supabase, usuario, perfil } = await obtenerPerfil();

  // El administrador sin barbería propia va directo a su panel.
  if (!perfil && (await esAdmin(supabase))) redirect("/admin");

  // Tiene cuenta, pero no es (o ya no es) parte del equipo.
  if (!perfil || !perfil.activo) {
    return (
      <main className="mx-auto max-w-sm px-4 py-16">
        <h1 className="text-xl font-bold">Tu cuenta no tiene acceso</h1>
        <p className="mt-2 text-sm text-suave">
          {usuario.email} no está registrado como barbero activo. Pídele al dueño que revise tu
          perfil.
        </p>
        <form action={cerrarSesion} className="mt-6">
          <button className="underline">Salir</button>
        </form>
      </main>
    );
  }

  // La barbería está suspendida (por ejemplo, por no pagar).
  if (!perfil.barberia_activa) {
    return (
      <main className="mx-auto max-w-sm px-4 py-16">
        <h1 className="text-xl font-bold">La barbería está suspendida</h1>
        <p className="mt-2 text-sm text-suave">
          {(diasParaPagar(perfil.pagado_hasta) ?? 0) < 0 ? "Se venció la mensualidad. " : ""}
          Por ahora no se puede usar el panel ni reservar en la página. Comunícate con quien te dio
          el sistema para volver a activarla.
          {process.env.DATOS_PAGO?.trim() ? ` Puedes pagar a: ${process.env.DATOS_PAGO.trim()}.` : ""}
        </p>
        <form action={cerrarSesion} className="mt-6">
          <button className="underline">Salir</button>
        </form>
      </main>
    );
  }

  const esDueno = perfil.rol === "dueno";

  return (
    // pb-24: espacio abajo para que la barra del celular no tape el contenido.
    <div className="mx-auto max-w-3xl px-4 pt-5 pb-24 md:pb-8">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-borde pb-4">
        <div className="flex items-center gap-3">
          <MarcaPequena barberia={{ slug: perfil.slug, plan: perfil.plan, logo_url: perfil.logo_url, fondo_url: null }} />
          <div>
            <p className="font-semibold leading-tight">{perfil.nombre}</p>
            <p className="text-xs text-suave">{esDueno ? "Dueño" : "Barbero"}</p>
          </div>
        </div>
        <NavPanel esDueno={esDueno} />
        <form action={cerrarSesion} className="hidden md:block">
          <button className="flex items-center gap-1.5 text-sm text-suave hover:text-texto">
            <LogOut size={16} />
            Salir
          </button>
        </form>
      </header>
      {esDueno && <AvisoMensualidad pagadoHasta={perfil.pagado_hasta} precio={perfil.precio_mensual} />}
      <div className="py-6">{children}</div>
    </div>
  );
}
