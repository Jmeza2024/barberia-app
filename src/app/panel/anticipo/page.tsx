// Página /panel/anticipo (solo el dueño): pedir o no un anticipo al reservar.
// Si está activo, el cliente paga el anticipo (o todo el corte), sube la foto
// del comprobante y el barbero la aprueba en la cita.
import { exigirDueno } from "@/lib/sesion";
import Aviso from "@/components/Aviso";
import FormConfirmar from "@/components/FormConfirmar";
import { MINUTOS_PARA_PAGAR } from "@/lib/anticipo";
import { guardarAnticipo } from "./acciones";

export default async function PaginaAnticipo({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const { supabase } = await exigirDueno();
  const { data: negocio } = await supabase
    .from("negocio")
    .select("anticipo_activo, anticipo_valor, anticipo_cuenta")
    .maybeSingle();

  const campo = "w-full rounded-lg border border-borde bg-transparent p-3";

  return (
    <section className="max-w-md">
      <h1 className="text-2xl font-bold">Anticipo al reservar</h1>
      <p className="mt-1 text-sm text-suave">
        El cliente paga una parte (o todo el corte) para separar su hora y sube la foto del comprobante. Tú lo
        apruebas en la cita. Si no lo sube en {MINUTOS_PARA_PAGAR} minutos, la cita se cancela sola y la hora queda
        libre. Lo que paga se descuenta del precio.
      </p>
      <Aviso texto={aviso} />

      <FormConfirmar
        action={guardarAnticipo}
        pregunta="¿Seguro que quieres guardar estos cambios del anticipo?"
        className="mt-4 space-y-4 rounded-xl border border-borde bg-tarjeta p-4"
      >
        <label className="flex items-center gap-3 font-medium">
          <input type="checkbox" name="activo" defaultChecked={negocio?.anticipo_activo ?? false} className="h-5 w-5" />
          Pedir anticipo al reservar
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-suave">Valor del anticipo</span>
          <input
            name="valor"
            inputMode="numeric"
            defaultValue={negocio?.anticipo_valor ?? 5000}
            className={campo}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-suave">A dónde te pagan</span>
          <input
            name="cuenta"
            defaultValue={negocio?.anticipo_cuenta ?? ""}
            placeholder="Nequi 300 123 4567 a nombre de Gabriel"
            maxLength={200}
            className={campo}
          />
        </label>
        <button className="boton-plata w-full rounded-xl py-3 font-semibold text-black">Guardar</button>
      </FormConfirmar>
    </section>
  );
}
