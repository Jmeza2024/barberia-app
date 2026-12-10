// La dirección sin nada (tuapp.com) lleva a la barbería principal.
// Así los QR y enlaces viejos siguen funcionando.
import { redirect } from "next/navigation";
import { BARBERIA_PRINCIPAL } from "@/lib/barberia";

export default function Raiz() {
  redirect(`/${BARBERIA_PRINCIPAL}`);
}
