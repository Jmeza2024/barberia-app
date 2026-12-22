// Un botón "Cambiar contraseña" que se abre y pide la nueva, para cuando
// alguien la olvida. Pregunta "¿Seguro?" antes de guardar.
import { KeyRound } from "lucide-react";
import FormConfirmar from "./FormConfirmar";

export default function CambiarClave({
  action,
  nombre,
}: {
  action: (datos: FormData) => void | Promise<void>;
  nombre: string;
}) {
  return (
    <details className="mt-3 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-1 underline">
        <KeyRound size={15} /> Cambiar contraseña
      </summary>
      <FormConfirmar
        action={action}
        pregunta={`¿Seguro que quieres cambiar la contraseña de ${nombre}? La anterior deja de servir.`}
        className="mt-2 flex flex-wrap gap-2"
      >
        <input
          name="clave"
          type="text"
          required
          minLength={8}
          autoComplete="off"
          placeholder="Nueva contraseña"
          className="min-w-0 flex-1 rounded-lg border border-borde bg-transparent p-2"
        />
        <button className="rounded-lg border border-borde px-3 py-2">Guardar</button>
        <p className="w-full text-xs text-suave">Mínimo 8, con mayúscula, minúscula y número. Mándasela por WhatsApp.</p>
      </FormConfirmar>
    </details>
  );
}
