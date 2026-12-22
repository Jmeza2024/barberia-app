// La marca TurnosYa: un boleto verde con un rayo (turno rápido) y el nombre.
export function IconoTurnosYa({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect x="4" y="12" width="56" height="40" rx="10" fill="#c6ff3d" />
      <path d="M36 18L24 34h10l-4 12 12-16H32z" fill="#0b0b0f" />
    </svg>
  );
}

export default function MarcaTurnosYa({ tamano = "text-2xl", icono = "h-8 w-8" }: { tamano?: string; icono?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <IconoTurnosYa className={icono} />
      <span className={`font-marca leading-none tracking-wide ${tamano}`}>
        TURNOS<span className="text-ya">YA</span>
      </span>
    </span>
  );
}
