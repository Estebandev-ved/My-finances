/** Clave del documento: el correo en minúsculas y sin espacios (las reglas lo buscan igual). */
export const adminKey = (email: string) => email.trim().toLowerCase()

/** Revisión simple de forma: algo@dominio.ext, sin espacios. */
export const validAdminEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminKey(email))
