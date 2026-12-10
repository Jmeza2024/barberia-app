// Foto de la barbería de fondo, fija: al bajar la página la foto no se mueve
// y el contenido pasa por encima (efecto "parallax").
// Usamos position: fixed en vez de background-attachment: fixed porque
// este último no funciona en los iPhone.
import Image from "next/image";

export default function FondoFoto({ src = "/fondo-barberia.jpg" }: { src?: string }) {
  return (
    <div aria-hidden className="fixed inset-0 -z-10">
      {/* La de Navia está en public/fondo-barberia.jpg y la genérica en
          public/fondo-generico.jpg. Las que suben las barberías vienen de
          Supabase y se muestran tal cual (unoptimized). */}
      <Image
        src={src}
        alt=""
        fill
        priority
        sizes="100vw"
        unoptimized={src.startsWith("http")}
        className="object-cover object-[50%_15%]"
      />
      {/* Capa oscura encima para que el texto blanco se lea bien
          (en el plan estándar es gris carbón, ver .dorado en globals.css). */}
      <div className="capa-foto absolute inset-0 bg-gradient-to-b from-black/45 via-black/60 to-black/80" />
    </div>
  );
}
