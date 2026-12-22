// Mientras carga una página de la barbería (inicio, reservar, tarjeta...),
// se ven unas cajitas que "palpitan" en vez de la pantalla vacía.
export default function Cargando() {
  return (
    <main className="mx-auto max-w-md animate-pulse px-4 py-8" aria-label="Cargando">
      <div className="mx-auto h-28 w-28 rounded-full bg-tarjeta" />
      <div className="mx-auto mt-5 h-8 w-56 rounded-lg bg-tarjeta" />
      <div className="mx-auto mt-3 h-4 w-40 rounded bg-tarjeta" />
      <div className="mt-10 h-14 rounded-xl bg-tarjeta" />
      {[1, 2, 3].map((n) => (
        <div key={n} className="mt-3 h-16 rounded-xl border border-borde bg-tarjeta" />
      ))}
    </main>
  );
}
