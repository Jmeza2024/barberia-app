"use client";
// useActionState conecta el formulario con la acción del servidor y nos
// devuelve su respuesta (el error) y si todavía está cargando.
// Los campos guardan lo escrito (useState): así, si la clave está mal, la
// página se queda igual, con el correo y la clave escritos y el mensaje debajo.
import { useActionState, useState } from "react";
import { iniciarSesion, type EstadoIngreso } from "./acciones";

const estiloCampo = "w-full rounded-lg border bg-transparent p-3";

const inicial: EstadoIngreso = { error: null, correo: "" };

export default function FormularioIngreso() {
  const [estado, accion, cargando] = useActionState(iniciarSesion, inicial);
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  // El mensaje se esconde apenas se vuelve a escribir.
  const [escribiendo, setEscribiendo] = useState(false);
  const error = !escribiendo && !cargando ? estado.error : null;

  return (
    <form action={accion} onSubmit={() => setEscribiendo(false)} className="mt-6 space-y-3">
      <input
        name="correo"
        type="email"
        required
        autoComplete="email"
        placeholder="Correo"
        value={correo}
        onChange={(e) => {
          setCorreo(e.target.value);
          setEscribiendo(true);
        }}
        className={`${estiloCampo} border-borde`}
      />
      <input
        name="contrasena"
        type="password"
        required
        autoComplete="current-password"
        placeholder="Contraseña"
        value={clave}
        onChange={(e) => {
          setClave(e.target.value);
          setEscribiendo(true);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "error-ingreso" : undefined}
        className={`${estiloCampo} ${error ? "border-red-500" : "border-borde"}`}
      />
      {error && (
        <p id="error-ingreso" role="alert" className="rounded-lg bg-red-950/60 p-3 text-sm text-red-200">
          {error}
        </p>
      )}
      <button
        disabled={cargando}
        className="w-full rounded-xl boton-plata py-4 font-semibold text-black disabled:opacity-50"
      >
        {cargando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
