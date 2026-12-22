// Reglas de las contraseñas: las mismas que pide Supabase (Authentication →
// Sign In / Providers → Email). Si se cambian allá, se cambian aquí.
export function problemaConClave(clave: string): string | null {
  if (clave.length < 8) return "La contraseña debe tener al menos 8 caracteres";
  if (!/[a-z]/.test(clave) || !/[A-Z]/.test(clave) || !/\d/.test(clave)) {
    return "La contraseña debe tener mayúscula, minúscula y número (por ejemplo Navia2026)";
  }
  return null;
}
