"use client";
// "¿Qué tal te pareció el servicio?": el cliente toca de 1 a 5 estrellas,
// escribe un comentario si quiere y lo envía. Solo una vez por cita.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";

const palabras = ["", "Malo", "Regular", "Bueno", "Muy bueno", "¡Excelente!"];

export default function CalificarServicio({ codigo, barbero }: { codigo: string; barbero: string }) {
  const router = useRouter();
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar() {
    if (!estrellas) return;
    if (!confirm(`¿Seguro que quieres enviar ${estrellas} estrella(s)? Después no se puede cambiar.`)) return;
    setEnviando(true);
    setError(null);
    const { error } = await supabase.rpc("calificar_cita", {
      p_codigo: codigo,
      p_estrellas: estrellas,
      p_comentario: comentario.trim() || null,
    });
    if (error) {
      setError(error.message);
      setEnviando(false);
      return;
    }
    router.refresh();
  }

  return (
    <section className="mt-6 rounded-xl border border-borde bg-tarjeta p-4 text-center">
      <h2 className="text-lg font-semibold">¿Qué tal te pareció el servicio?</h2>
      <p className="text-sm text-suave">Califica tu corte con {barbero}</p>
      <div className="mt-3 flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setEstrellas(n)}
            aria-label={`${n} estrella${n > 1 ? "s" : ""}`}
            className="p-1"
          >
            <Star
              size={36}
              className={n <= estrellas ? "fill-amber-400 text-amber-400" : "text-zinc-500"}
            />
          </button>
        ))}
      </div>
      <p className="h-5 text-sm font-semibold">{palabras[estrellas]}</p>
      {estrellas > 0 && (
        <>
          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder="Cuéntanos algo más (opcional)"
            className="mt-3 w-full rounded-lg border border-borde bg-transparent p-3 text-sm"
          />
          <button
            type="button"
            onClick={enviar}
            disabled={enviando}
            className="mt-3 w-full rounded-xl boton-plata py-3 font-semibold text-black disabled:opacity-50"
          >
            {enviando ? "Enviando…" : "Enviar calificación"}
          </button>
        </>
      )}
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </section>
  );
}
