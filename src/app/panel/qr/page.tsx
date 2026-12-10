// Página /panel/qr: el QR de la barbería, que lleva a su propia página
// (tuapp.com/navia). Se puede descargar para imprimirlo o mandarlo por WhatsApp.
import { headers } from "next/headers";
import { Download, ExternalLink, MessageCircle } from "lucide-react";
import QRCode from "qrcode";
import { obtenerPerfil } from "@/lib/sesion";
import { direccionSitio } from "@/lib/sitio";

export default async function PaginaQR() {
  const { supabase, perfil } = await obtenerPerfil();
  const { data: negocio } = await supabase.from("negocio").select("nombre").maybeSingle();

  const enlace = `${direccionSitio(await headers())}/${perfil?.slug}`;
  const nombre = negocio?.nombre ?? "la barbería";
  // El dibujo para la pantalla y una imagen grande para descargar e imprimir.
  const opciones = { margin: 2, errorCorrectionLevel: "M" as const, color: { dark: "#000000", light: "#ffffff" } };
  const [dibujo, imagen] = await Promise.all([
    QRCode.toString(enlace, { ...opciones, type: "svg" }),
    QRCode.toDataURL(enlace, { ...opciones, width: 1200 }),
  ]);
  const mensaje = `Reserva tu cita en ${nombre} desde el celular: ${enlace}`;
  const boton = "flex items-center justify-center gap-2 rounded-xl border border-borde py-3 text-sm";

  return (
    <section className="max-w-md space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Mi QR</h1>
        <p className="mt-1 text-sm text-suave">
          Al escanearlo, el cliente llega a la página de {nombre} para ver los servicios y reservar.
        </p>
      </div>

      <div className="rounded-2xl border border-borde bg-white p-5">
        {/* El SVG lo genera la librería qrcode en el servidor. */}
        <div className="mx-auto max-w-72 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: dibujo }} />
        <p className="mt-3 text-center text-sm font-semibold break-all text-black">{enlace}</p>
      </div>

      <a href={imagen} download={`qr-${perfil?.slug}.png`} className={`boton-plata ${boton} font-semibold text-black`}>
        <Download size={18} />
        Descargar QR
      </a>
      <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" className={boton}>
        <MessageCircle size={18} />
        Mandar el enlace por WhatsApp
      </a>
      <a href={enlace} target="_blank" className={boton}>
        <ExternalLink size={18} />
        Ver mi página
      </a>
    </section>
  );
}
