"use client";
// El enlace para reservar citas de una barbería, con un botón para copiarlo
// y mandarlo por WhatsApp o ponerlo en Instagram.
import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";

export default function EnlaceCitas({ enlace }: { enlace: string }) {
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
    <div className="mt-3 rounded-lg border border-borde p-3">
      <p className="font-medium">Enlace para reservar citas</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <a href={enlace} target="_blank" className="inline-flex min-w-0 items-center gap-1 break-all text-sm underline">
          {enlace}
          <ExternalLink size={12} className="shrink-0" />
        </a>
        <button type="button" onClick={copiar} className="flex items-center gap-1.5 rounded-lg border border-borde px-3 py-1.5 text-xs">
          {copiado ? <Check size={14} /> : <Copy size={14} />}
          {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
    </div>
  );
}
