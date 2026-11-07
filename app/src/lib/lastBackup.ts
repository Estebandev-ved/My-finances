const KEY = 'myfinance:last-cloud-ok'
const SNOOZE = 'myfinance:backup-nudge-snooze'
const DAY = 86_400_000

/** Anota cuándo fue la última vez que el respaldo en la nube salió bien (vive en este dispositivo). */
export function markCloudOk(now = Date.now()) {
  try {
    localStorage.setItem(KEY, String(now))
  } catch {
    /* sin almacenamiento */
  }
}

export function lastCloudOk(): number | null {
  try {
    const n = Number(localStorage.getItem(KEY))
    return Number.isFinite(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

/**
 * Cuántos días lleva el respaldo sin actualizarse, si ya es para avisar (3 o más días con datos anotados).
 * Devuelve null si todo está bien o si la persona pidió que no se le insista hoy.
 */
export function staleBackupDays(txCount: number, now = Date.now(), last = lastCloudOk()): number | null {
  if (txCount < 5) return null
  try {
    const until = Number(localStorage.getItem(SNOOZE))
    if (until > now) return null
  } catch {
    /* sin almacenamiento */
  }
  if (last === null) return null // aún no sabemos: la primera subida lo anota
  const days = Math.floor((now - last) / DAY)
  return days >= 3 ? days : null
}

export function snoozeBackupNudge(now = Date.now()) {
  try {
    localStorage.setItem(SNOOZE, String(now + DAY))
  } catch {
    /* sin almacenamiento */
  }
}
