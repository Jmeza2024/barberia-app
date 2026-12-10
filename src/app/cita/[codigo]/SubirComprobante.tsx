"use client";
// El cliente sube la foto del comprobante del anticipo. La foto va directo a
// Supabase Storage (carpeta "comprobantes", privada) y después se le avisa a
// la base de datos para que la cita quede "por revisar".
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];

export default function SubirComprobante({ codigo }: { codigo: string }) {
  const router = useRouter();
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar() {
    if (!archivo) return;
    if (!TIPOS.includes(archivo.type)) return setError("La foto debe ser JPG, PNG o WEBP.");
    if (archivo.size > 5 * 1024 * 1024) return setError("La foto pesa más de 5 MB. Toma un pantallazo más pequeño.");
    if (!confirm("¿Seguro que quieres enviar esta foto como comprobante?")) return;

    setEnviando(true);
    setError(null);
    const extension = archivo.type.split("/")[1].replace("jpeg", "jpg");
    const ruta = `${codigo}/${Date.now()}.${extension}`;

    const subida = await supabase.storage.from("comprobantes").upload(ruta, archivo, { contentType: archivo.type });
    if (subida.error) {
      setError("No se pudo subir la foto. Puede que se haya acabado el tiempo; recarga la página.");
      setEnviando(false);
      return;
    }
    const { error } = await supabase.rpc("enviar_comprobante", { p_codigo: codigo, p_archivo: ruta });
    if (error) {
      setError(error.message);
      setEnviando(false);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3 space-y-3">
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-borde p-4 text-sm">
        <Upload size={18} />
        {archivo ? archivo.name : "Elegir la foto del comprobante"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            setArchivo(e.target.files?.[0] ?? null);
            setError(null);
          }}
        />
      </label>
      {error && <p className="rounded-lg bg-red-950/60 p-3 text-sm text-red-200">{error}</p>}
      <button
        type="button"
        onClick={enviar}
        disabled={!archivo || enviando}
        className="boton-plata w-full rounded-xl py-3 font-semibold disabled:opacity-50"
      >
        {enviando ? "Enviando…" : "Enviar comprobante"}
      </button>
    </div>
  );
}
