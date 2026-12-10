// El logo y la foto de fondo de una barbería con plan personalizado:
// se ven en pequeño y se pueden subir, cambiar o quitar.
/* eslint-disable @next/next/no-img-element -- miniaturas de imágenes de Supabase */
import { quitarImagen, subirImagen } from "./acciones";
import FormConfirmar from "@/components/FormConfirmar";

function Imagen({ id, tipo, url }: { id: string; tipo: "logo" | "fondo"; url: string | null }) {
  const titulo = tipo === "logo" ? "Logo" : "Foto de fondo";
  return (
    <div className="rounded-lg border border-borde p-3">
      <p className="font-medium">{titulo}</p>
      {url ? (
        <img
          src={url}
          alt={titulo}
          className={`mt-2 rounded-md bg-black ${tipo === "logo" ? "h-20 w-20 object-contain" : "h-20 w-full object-cover"}`}
        />
      ) : (
        <p className="mt-2 text-xs text-suave">Sin {tipo === "logo" ? "logo" : "foto"}: se ve el diseño normal.</p>
      )}
      <FormConfirmar
        action={subirImagen.bind(null, id, tipo)}
        pregunta={`¿Seguro que quieres ${url ? "cambiar" : "subir"} ${tipo === "logo" ? "el logo" : "la foto de fondo"}?`}
        className="mt-2 space-y-2"
      >
        <input
          name="archivo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          required
          className="block w-full text-xs file:mr-2 file:rounded-md file:border-0 file:bg-boton file:px-2 file:py-1 file:text-texto"
        />
        <button className="rounded-lg border border-borde px-3 py-1.5 text-xs">{url ? "Cambiar" : "Subir"}</button>
      </FormConfirmar>
      {url && (
        <FormConfirmar
          action={quitarImagen.bind(null, id, tipo)}
          pregunta={`¿Seguro que quieres quitar ${tipo === "logo" ? "el logo" : "la foto de fondo"}?`}
          className="mt-1"
        >
          <button className="text-xs text-red-400 underline">Quitar</button>
        </FormConfirmar>
      )}
    </div>
  );
}

export default function Imagenes({ id, logo, fondo }: { id: string; logo: string | null; fondo: string | null }) {
  return (
    <div className="mt-3">
      <p className="text-xs text-suave">PNG, JPG o WEBP de hasta 4 MB. El logo se ve mejor con fondo transparente (PNG).</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Imagen id={id} tipo="logo" url={logo} />
        <Imagen id={id} tipo="fondo" url={fondo} />
      </div>
    </div>
  );
}
