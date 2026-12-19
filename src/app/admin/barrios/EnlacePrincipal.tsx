"use client";
// El enlace principal (donde se eligen los barrios) con su QR, para la publicidad.
import { useState } from "react";
import { Check, Copy, Download, ExternalLink } from "lucide-react";

export default function EnlacePrincipal({ enlace, qr }: { enlace: string; qr: string }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      prompt("Copia el enlace:", enlace);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border-2 border-white/70 bg-black/30 p-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- el QR se genera en el servidor */}
      <img src={qr} alt={`QR de ${enlace}`} className="h-28 w-28 rounded-lg bg-white p-1" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Enlace principal (para la publicidad)</p>
        <p className="text-xs text-suave">Aquí la gente elige su barrio y ve las barberías.</p>
        <a href={enlace} target="_blank" className="mt-1 inline-flex items-center gap-1 text-sm break-all underline">
          {enlace}
          <ExternalLink size={12} className="shrink-0" />
        </a>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={copiar} className="flex items-center gap-1.5 rounded-lg border border-borde px-3 py-1.5 text-xs">
            {copiado ? <Check size={14} /> : <Copy size={14} />}
            {copiado ? "Copiado" : "Copiar enlace"}
          </button>
          <a href={qr} download="qr-turnosya.png" className="flex items-center gap-1.5 rounded-lg border border-borde px-3 py-1.5 text-xs">
            <Download size={14} />
            Descargar QR
          </a>
        </div>
      </div>
    </div>
  );
}
