/**
 * Segundo permiso: además de las cifras de plata, sumar al grupo los datos de hábito (nivel, racha, ocupación del avatar).
 * Quien aceptó compartir antes de que existieran no lo dio, así que se pregunta aparte. Vive en este dispositivo.
 */
const KEY = 'myfinance:habit-consent'

export function hasHabitConsent(): boolean {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}

export function setHabitConsent(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, String(Date.now()))
    else {
      localStorage.removeItem(KEY)
      localStorage.removeItem('myfinance:usage') // sin permiso no se conserva el tiempo de uso medido
    }
  } catch {
    /* sin almacenamiento */
  }
}
