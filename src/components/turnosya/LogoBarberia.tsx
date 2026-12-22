// El logo de una barbería en el directorio. Si no tiene, un círculo con su inicial.
/* eslint-disable @next/next/no-img-element -- los logos vienen de Supabase y no tienen tamaño fijo */
import { MarcaLogo } from "@/components/Logo";

export default function LogoBarberia({
  logo,
  nombre,
  className = "h-12 w-12",
}: {
  logo: string | null; // una dirección de imagen, "integrado" (el logo de Navia) o null
  nombre: string;
  className?: string;
}) {
  if (logo === "integrado") {
    return (
      <span className={`flex shrink-0 items-center justify-center rounded-full bg-black ${className}`}>
        <MarcaLogo className="h-full w-full" />
      </span>
    );
  }
  if (logo) {
    return <img src={logo} alt="" className={`shrink-0 rounded-full border border-white/10 bg-black object-contain ${className}`} />;
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-ty-sub font-marca text-xl text-ya ${className}`}
      aria-hidden
    >
      {nombre.trim().charAt(0).toUpperCase()}
    </span>
  );
}
