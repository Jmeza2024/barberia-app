"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoIngreso = { error: string | null; correo: string };

// Recibe el formulario de ingreso. Si hay error, lo devuelve para mostrarlo,
// junto con el correo para no tener que escribirlo otra vez.
export async function iniciarSesion(_estadoAnterior: EstadoIngreso, datos: FormData) {
  const correo = String(datos.get("correo") ?? "").trim();
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: correo,
    password: String(datos.get("contrasena") ?? ""),
  });

  if (error) {
    // Supabase no dice si lo que está mal es el correo o la clave (así nadie
    // puede averiguar qué correos tienen cuenta), por eso se nombran los dos.
    const mensaje = /invalid login credentials/i.test(error.message)
      ? "Tu clave es incorrecta. Revisa también que el correo esté bien escrito."
      : /email not confirmed/i.test(error.message)
        ? "Este correo todavía no está confirmado."
        : "No se pudo entrar. Intenta otra vez en un momento.";
    return { error: mensaje, correo };
  }
  redirect("/panel");
}

export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  redirect("/ingresar");
}
