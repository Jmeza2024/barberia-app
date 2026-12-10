// El aviso que ve el dueño en su panel desde 3 días antes de que venza la
// mensualidad, todos los días hasta que pague.
import { CreditCard } from "lucide-react";
import { formatoPesos } from "@/lib/formato";
import { DIAS_DE_AVISO, diaDeSuspension, diasParaPagar } from "@/lib/mensualidad";

export default function AvisoMensualidad({ pagadoHasta, precio }: { pagadoHasta: string | null; precio: number }) {
  const dias = diasParaPagar(pagadoHasta);
  if (dias === null || dias > DIAS_DE_AVISO || !pagadoHasta) return null;

  const cuando = dias <= 0 ? "vence hoy" : dias === 1 ? "vence mañana" : `vence en ${dias} días`;
  // Cómo pagarte (por ejemplo "Nequi 300 123 4567"). Se pone en Netlify, en la variable DATOS_PAGO.
  const datosPago = process.env.DATOS_PAGO?.trim();

  return (
    <div className="mt-4 flex gap-3 rounded-xl border-2 border-amber-500/70 bg-amber-950/30 p-4 text-sm">
      <CreditCard size={20} className="mt-0.5 shrink-0 text-amber-300" />
      <div>
        <p className="font-semibold text-amber-200">
          Tu mensualidad {cuando}
          {precio > 0 ? ` (${formatoPesos(precio)})` : ""}
        </p>
        <p className="mt-1 text-amber-100/80">
          Si no está paga, la barbería se suspende el {diaDeSuspension(pagadoHasta).toLowerCase()} y no se podrá reservar
          ni usar el panel.
          {datosPago ? ` Puedes pagar a: ${datosPago}.` : " Comunícate con quien te dio el sistema para pagarla."}
        </p>
      </div>
    </div>
  );
}
