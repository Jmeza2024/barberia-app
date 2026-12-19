// Muestra de 0 a 5 estrellas llenas según el promedio (ej. 4.3 → 4 llenas).
import { Star } from "lucide-react";

export default function Estrellas({ valor, tamano = 16 }: { valor: number; tamano?: number }) {
  const llenas = Math.round(valor);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${valor} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={tamano}
          className={n <= llenas ? "fill-amber-400 text-amber-400" : "text-zinc-500"}
          aria-hidden
        />
      ))}
    </span>
  );
}
