// El dibujo de cada servicio en la carta del plan estándar (recuadro dorado).
// Se elige por el nombre o la categoría: barba, facial, peinado... y si no
// coincide con nada, las tijeras. Si el nombre dice "corte" (Corte y barba), van las tijeras.
type Dibujo = "tijera" | "navaja" | "peine" | "brocha";

export function dibujoDe(nombre: string, categoria: string): Dibujo {
  const texto = `${nombre} ${categoria}`.toLowerCase();
  if (/corte/.test(nombre.toLowerCase())) return "tijera";
  if (/barba|afeit|navaja|bigote/.test(texto)) return "navaja";
  if (/facial|limpieza|mascarilla|masaje|spa/.test(texto)) return "brocha";
  if (/peinad|ceja|cera|tinte|color|keratina|alisad/.test(texto)) return "peine";
  return "tijera";
}

export default function IconoServicio({ nombre, categoria }: { nombre: string; categoria: string }) {
  const dibujo = dibujoDe(nombre, categoria);
  return (
    <span
      aria-hidden
      className="flex h-11 w-11 flex-none items-center justify-center rounded-lg border-[1.5px] border-[#c9a45c] bg-[#34353b]"
    >
      <svg
        viewBox="0 0 32 32"
        className="h-6 w-6"
        fill="none"
        stroke="#c9a45c"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {dibujo === "tijera" && (
          <>
            <circle cx="8" cy="24" r="4" />
            <circle cx="24" cy="24" r="4" />
            <path d="M10.8 21.2 25 4M21.2 21.2 7 4" />
          </>
        )}
        {dibujo === "navaja" && (
          <>
            <path d="M5 20 20 5c2 0 4 1 5 3L12 21z" />
            <path d="M12 21l-2 6c-.4 1.2 1 2 2 1.3l4-5.3" />
          </>
        )}
        {dibujo === "peine" && (
          <>
            <rect x="4" y="9" width="24" height="6" rx="1.5" />
            <path d="M6.5 15v8M9.5 15v8M12.5 15v8M15.5 15v8M18.5 15v8M21.5 15v8M24.5 15v8" />
          </>
        )}
        {dibujo === "brocha" && (
          <>
            <path d="M10 15c0-6 3-11 6-11s6 5 6 11z" />
            <rect x="11" y="15" width="10" height="4" rx="1" />
            <path d="M13 19h6l-1 9h-4z" />
          </>
        )}
      </svg>
    </span>
  );
}
