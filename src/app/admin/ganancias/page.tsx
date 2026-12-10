// Página /admin/ganancias: cuánto has ganado con cada barbería. La venta
// del sistema, el logo y fondo, las mensualidades y otros cobros.
import { Trash2 } from "lucide-react";
import Aviso from "@/components/Aviso";
import { formatoPesos, hoyEnBogota } from "@/lib/formato";
import { fechaBonita } from "@/lib/mensualidad";
import { exigirAdmin } from "@/lib/sesion";
import { borrarCobro, registrarCobro } from "../acciones";
import FormConfirmar from "@/components/FormConfirmar";

export const dynamic = "force-dynamic";

type Concepto = "mensualidad" | "instalacion" | "personalizacion" | "otro";

const NOMBRES: Record<Concepto, string> = {
  instalacion: "Venta del sistema",
  personalizacion: "Logo y fondo",
  mensualidad: "Mensualidad",
  otro: "Otro",
};
const ORDEN: Concepto[] = ["instalacion", "personalizacion", "mensualidad", "otro"];

type Pago = {
  id: string;
  barberia_id: string;
  concepto: Concepto;
  monto: number;
  nota: string | null;
  pagado_en: string;
};

const estiloCampo = "mt-1 block w-full rounded-lg border border-borde bg-transparent p-2 text-sm";

export default async function PaginaGanancias({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const { supabase } = await exigirAdmin();

  const [{ data: lista }, { data: datosPagos }] = await Promise.all([
    supabase.rpc("listar_barberias"),
    supabase.from("pagos").select("id, barberia_id, concepto, monto, nota, pagado_en").order("pagado_en", { ascending: false }),
  ]);
  const barberias = (lista ?? []) as { id: string; slug: string; nombre: string | null }[];
  const pagos = (datosPagos ?? []) as Pago[];
  const nombreDe = new Map(barberias.map((b) => [b.id, b.nombre ?? b.slug]));

  // Fecha del cobro en Colombia ("AAAA-MM-DD").
  const dia = (p: Pago) => new Date(p.pagado_en).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
  const hoy = hoyEnBogota();
  const mes = hoy.slice(0, 7);

  const total = pagos.reduce((s, p) => s + p.monto, 0);
  const delMes = pagos.filter((p) => dia(p).startsWith(mes)).reduce((s, p) => s + p.monto, 0);
  const porConcepto = new Map<Concepto, number>();
  for (const p of pagos) porConcepto.set(p.concepto, (porConcepto.get(p.concepto) ?? 0) + p.monto);

  // Por barbería: cuánto de cada cosa y el total.
  const porBarberia = barberias
    .map((b) => {
      const suyos = pagos.filter((p) => p.barberia_id === b.id);
      const partes = new Map<Concepto, number>();
      for (const p of suyos) partes.set(p.concepto, (partes.get(p.concepto) ?? 0) + p.monto);
      return { id: b.id, nombre: nombreDe.get(b.id)!, partes, total: suyos.reduce((s, p) => s + p.monto, 0) };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Ganancias</h1>
        <p className="text-sm text-suave">Lo que te han pagado las barberías.</p>
        <Aviso texto={aviso} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-borde p-4">
          <p className="text-xs text-suave">Total ganado</p>
          <p className="mt-1 text-2xl font-bold">{formatoPesos(total)}</p>
        </div>
        <div className="rounded-xl border border-borde p-4">
          <p className="text-xs text-suave">Este mes</p>
          <p className="mt-1 text-2xl font-bold">{formatoPesos(delMes)}</p>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {ORDEN.map((c) => (
          <li key={c} className="rounded-lg border border-borde p-3">
            <p className="text-xs text-suave">{NOMBRES[c]}</p>
            <p className="font-semibold">{formatoPesos(porConcepto.get(c) ?? 0)}</p>
          </li>
        ))}
      </ul>

      <div>
        <h2 className="text-lg font-semibold">Por barbería</h2>
        <ul className="mt-2 space-y-2">
          {porBarberia.map((b) => (
            <li key={b.id} className="rounded-xl border border-borde p-4 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-base font-semibold">{b.nombre}</p>
                <p className="text-base font-bold">{formatoPesos(b.total)}</p>
              </div>
              <ul className="mt-2 space-y-1 text-suave">
                {ORDEN.map((c) => (
                  <li key={c} className="flex justify-between">
                    <span>{NOMBRES[c]}</span>
                    <span>{formatoPesos(b.partes.get(c) ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-borde p-4">
        <h2 className="text-lg font-semibold">Anotar un cobro</h2>
        <p className="text-xs text-suave">
          Para la venta del sistema, el logo y fondo u otra cosa. Las mensualidades se anotan solas cuando tocas
          &quot;Marcar pagado&quot; en Barberías.
        </p>
        <FormConfirmar
          action={registrarCobro}
          pregunta="¿Seguro que quieres guardar este cobro?"
          className="mt-3 grid gap-3 sm:grid-cols-2"
        >
          <label className="text-xs">
            Barbería
            <select name="barberia" required className={estiloCampo}>
              {barberias.map((b) => (
                <option key={b.id} value={b.id} className="bg-black">
                  {b.nombre ?? b.slug}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            Qué le cobraste
            <select name="concepto" required className={estiloCampo} defaultValue="instalacion">
              {ORDEN.map((c) => (
                <option key={c} value={c} className="bg-black">
                  {NOMBRES[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            Cuánto
            <input name="monto" inputMode="numeric" required placeholder="300000" className={estiloCampo} />
          </label>
          <label className="text-xs">
            Fecha
            <input name="fecha" type="date" required defaultValue={hoy} className={estiloCampo} />
          </label>
          <label className="text-xs sm:col-span-2">
            Nota (opcional)
            <input name="nota" maxLength={200} placeholder="Ej. pagó la mitad" className={estiloCampo} />
          </label>
          <button className="boton-plata rounded-xl py-3 font-semibold text-black sm:col-span-2">Guardar cobro</button>
        </FormConfirmar>
      </div>

      <div>
        <h2 className="text-lg font-semibold">Todos los cobros</h2>
        {pagos.length === 0 && <p className="mt-2 text-sm text-suave">Todavía no hay cobros anotados.</p>}
        <ul className="mt-2 divide-y divide-borde rounded-xl border border-borde text-sm">
          {pagos.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 p-3">
              <div>
                <p className="font-medium">
                  {nombreDe.get(p.barberia_id) ?? "Barbería borrada"} · {NOMBRES[p.concepto]}
                </p>
                <p className="text-xs text-suave">
                  {fechaBonita(dia(p))}
                  {p.nota ? ` · ${p.nota}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-semibold">{formatoPesos(p.monto)}</p>
                <FormConfirmar
                  action={borrarCobro.bind(null, p.id)}
                  pregunta={`¿Seguro que quieres borrar este cobro de ${formatoPesos(p.monto)}? No se puede deshacer.`}
                >
                  <button aria-label="Borrar cobro" className="text-red-400">
                    <Trash2 size={16} />
                  </button>
                </FormConfirmar>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
