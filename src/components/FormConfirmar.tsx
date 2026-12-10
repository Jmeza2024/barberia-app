"use client";
// Un formulario que pregunta "¿Seguro?" antes de guardar el cambio.
// Si se toca "Cancelar", no se envía nada.
export default function FormConfirmar({
  action,
  pregunta,
  className,
  children,
}: {
  action: (datos: FormData) => void | Promise<void>;
  pregunta: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(evento) => {
        if (!confirm(pregunta)) evento.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
