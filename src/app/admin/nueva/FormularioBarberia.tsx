"use client";
import { useActionState } from "react";
import { crearBarberia, type EstadoNueva } from "../acciones";

const estiloCampo = "w-full rounded-lg border border-borde bg-transparent p-3";

const inicial: EstadoNueva = {
  error: null,
  valores: { nombre: "", slug: "", dueno: "", correo: "", plan: "estandar" },
  intento: 0,
};

export default function FormularioBarberia({ sitio }: { sitio: string }) {
  const [estado, accion, cargando] = useActionState(crearBarberia, inicial);
  const v = estado.valores;

  return (
    <form
      key={estado.intento}
      action={accion}
      onSubmit={(evento) => {
        if (!confirm("¿Seguro que quieres crear esta barbería y la cuenta del dueño?")) evento.preventDefault();
      }}
      className="space-y-3 rounded-xl border border-borde bg-tarjeta p-4 text-sm"
    >
      {estado.error && <p className="rounded-lg bg-red-950/60 p-3 text-red-200">{estado.error}</p>}

      <h2 className="text-base font-semibold">La barbería</h2>
      <input name="nombre" required placeholder="Nombre (ej. El Corte)" defaultValue={v.nombre} className={estiloCampo} />
      <label className="block">
        <span className="text-xs text-suave">Dirección (si la dejas vacía, sale del nombre)</span>
        <div className="mt-1 flex items-center gap-1">
          <span className="shrink-0 text-suave">{sitio}/</span>
          <input name="slug" placeholder="el-corte" defaultValue={v.slug} className={estiloCampo} />
        </div>
      </label>
      <label className="block">
        <span className="text-xs text-suave">Plan</span>
        <select name="plan" defaultValue={v.plan} className={`${estiloCampo} mt-1 bg-tarjeta`}>
          <option value="estandar">Estándar: fondo y logo de la app</option>
          <option value="personalizado">Personalizado: su logo y su fondo</option>
        </select>
      </label>

      <h2 className="pt-2 text-base font-semibold">El dueño</h2>
      <input name="dueno" required placeholder="Nombre del dueño" defaultValue={v.dueno} className={estiloCampo} />
      <input name="correo" type="email" required placeholder="Correo para entrar" defaultValue={v.correo} className={estiloCampo} />
      <input name="contrasena" type="text" required minLength={8} placeholder="Contraseña (8+, con mayúscula, minúscula y número)" className={estiloCampo} />

      <button disabled={cargando} className="boton-plata w-full rounded-xl py-3 font-semibold text-ty disabled:opacity-50">
        {cargando ? "Creando…" : "Crear barbería"}
      </button>
      <p className="text-xs text-suave">Entrégale al dueño su correo y contraseña. Entra por /ingresar.</p>
    </form>
  );
}
