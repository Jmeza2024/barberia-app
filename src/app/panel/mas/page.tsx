// Página /panel/mas: en el celular, las opciones que no caben en la barra de abajo.
import Link from "next/link";
import { BarChart3, Calculator, ChevronRight, Clock, LogOut, Package, QrCode, Scissors, Shield, Star, Users, Wallet } from "lucide-react";
import { esAdmin, obtenerPerfil } from "@/lib/sesion";
import { cerrarSesion } from "../../ingresar/acciones";
import { PRODUCTOS_ACTIVOS } from "@/lib/funciones";

const estiloFila = "flex w-full items-center gap-3 px-4 py-4";

export default async function PaginaMas() {
  const { supabase, perfil } = await obtenerPerfil();
  const esDueno = perfil?.rol === "dueno";

  const opciones = [
    ...(PRODUCTOS_ACTIVOS
      ? [{ href: "/panel/productos", nombre: "Productos", detalle: "Precios y unidades", icono: Package }]
      : []),
    {
      href: "/panel/horario",
      nombre: "Horario y días libres",
      detalle: esDueno ? "Apertura, pausa, cierre y días cerrados" : "Cerrar un día que no trabajas",
      icono: Clock,
    },
    { href: "/panel/qr", nombre: "Mi QR", detalle: "El código para que reserven", icono: QrCode },
    { href: "/panel/calificaciones", nombre: "Calificaciones", detalle: "Lo que opinan los clientes", icono: Star },
    ...(esDueno
      ? [
          { href: "/panel/servicios", nombre: "Servicios", detalle: "Nombres, precios y duración", icono: Scissors },
          { href: "/panel/reportes", nombre: "Reportes", detalle: "Ganancias y comisiones", icono: BarChart3 },
          { href: "/panel/cierre", nombre: "Cierre de caja", detalle: "Pagar a barberos, vales y gastos", icono: Calculator },
          { href: "/panel/barberos", nombre: "Barberos", detalle: "Nombres, comisión, borrar", icono: Users },
          { href: "/panel/anticipo", nombre: "Anticipo", detalle: "Cobrar una parte al reservar", icono: Wallet },
        ]
      : []),
    ...((await esAdmin(supabase))
      ? [{ href: "/admin", nombre: "Administrador", detalle: "Todas las barberías", icono: Shield }]
      : []),
  ];

  return (
    <section className="max-w-md">
      <h1 className="text-2xl font-bold">Más</h1>
      <ul className="mt-4 divide-y divide-borde overflow-hidden rounded-xl border border-borde bg-tarjeta">
        {opciones.map((o) => (
          <li key={o.href}>
            <Link href={o.href} className={estiloFila}>
              <o.icono size={20} className="text-suave" />
              <span className="flex-1">
                <span className="block font-medium">{o.nombre}</span>
                <span className="block text-xs text-suave">{o.detalle}</span>
              </span>
              <ChevronRight size={18} className="text-suave" />
            </Link>
          </li>
        ))}
        <li>
          <form action={cerrarSesion}>
            <button className={`${estiloFila} text-left text-red-400`}>
              <LogOut size={20} />
              Salir
            </button>
          </form>
        </li>
      </ul>
    </section>
  );
}
