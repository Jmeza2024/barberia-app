// Todas las páginas de /admin: solo para el administrador del sistema.
import Link from "next/link";
import { LogOut } from "lucide-react";
import { exigirAdmin } from "@/lib/sesion";
import { cerrarSesion } from "../ingresar/acciones";

export const dynamic = "force-dynamic";

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const { usuario, perfil } = await exigirAdmin();

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-borde pb-4">
        <div>
          <p className="font-semibold leading-tight">Administrador</p>
          <p className="text-xs text-suave">{usuario.email}</p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm whitespace-nowrap">
          <Link href="/admin" className="text-suave hover:text-texto">Barberías</Link>
          <Link href="/admin/barrios" className="text-suave hover:text-texto">Barrios</Link>
          <Link href="/admin/ganancias" className="text-suave hover:text-texto">Ganancias</Link>
          {perfil && <Link href="/panel" className="text-suave hover:text-texto">Mi panel</Link>}
          <form action={cerrarSesion}>
            <button className="flex items-center gap-1.5 text-suave hover:text-texto">
              <LogOut size={16} />
              Salir
            </button>
          </form>
        </nav>
      </header>
      <div className="py-6">{children}</div>
    </div>
  );
}
