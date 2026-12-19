"use client";
// Los enlaces y el QR de una barbería en /admin: para pegarlos en los estados
// de WhatsApp, en Instagram o imprimir el QR.
import { useState } from "react";
import { Check, Copy, Download, ExternalLink, QrCode } from "lucide-react";

function Copiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      prompt("Copia el enlace:", texto);
    }
  }
  return (
    <button type="button" onClick={copiar} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-borde px-3 py-1.5 text-xs">
      {copiado ? <Check size={14} /> : <Copy size={14} />}
      {copiado ? "Copiado" : "Copiar"}
    </button>
  );
}

function Fila({ titulo, enlace }: { titulo: string; enlace: string }) {
  return (
    <div className="mt-2">
      <p className="text-xs text-suave">{titulo}</p>
      <div className="mt-1 flex items-center gap-2">
        <a href={enlace} target="_blank" className="inline-flex min-w-0 items-center gap-1 text-sm break-all underline">
          {enlace}
          <ExternalLink size={12} className="shrink-0" />
        </a>
        <Copiar texto={enlace} />
      </div>
    </div>
  );
}

export default function EnlaceCitas({ slug, sitio, qr }: { slug: string; sitio: string; qr: string }) {
  const pagina = `${sitio}/${slug}`;
  return (
    <div className="mt-3 rounded-lg border border-borde p-3">
      <p className="font-medium">Enlaces y QR</p>
      <Fila titulo="Página de la barbería (servicios, equipo y reservar)" enlace={pagina} />
      <Fila titulo="Directo a reservar" enlace={`${pagina}/reservar`} />
      <details className="mt-3">
        <summary className="flex cursor-pointer items-center gap-1.5 text-sm underline">
          <QrCode size={15} />
          Ver QR
        </summary>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- el QR se genera en el servidor */}
          <img src={qr} alt={`QR de ${pagina}`} className="h-36 w-36 rounded-lg bg-white p-1" />
          <a href={qr} download={`qr-${slug}.png`} className="flex items-center gap-1.5 rounded-lg border border-borde px-3 py-2 text-xs">
            <Download size={14} />
            Descargar QR
          </a>
        </div>
        <p className="mt-2 text-xs text-suave">El QR lleva a la página de la barbería. Sirve para estados de WhatsApp, Instagram o para imprimirlo.</p>
      </details>
    </div>
  );
}
