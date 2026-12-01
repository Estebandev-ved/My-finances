/**
 * Regalo de regreso: quien vuelve a abrir la app tras 7 días o más recibe monedas de Tití (sin valor en plata real).
 * Se mide con `users/{uid}.lastSeen` ANTES de que la app lo actualice, que es lo mismo que miden los correos de
 * inactividad (correos/inactivity.js). No depende de haber abierto un correo: es para cualquiera que vuelva.
 * Lo pendiente se guarda en el dispositivo hasta que la persona lo reclame (una sola vez por regreso).
 */
const DAY = 86_400_000

/** Monedas del regalo. OJO: el mismo número está en los correos (correos/inactivity.js → COMEBACK_COINS). */
export const COMEBACK_COINS = 50
/** Días lejos de la app para que cuente como "regreso". */
export const COMEBACK_AFTER_DAYS = 7
/** Si no lo reclama en este tiempo, el regalo pendiente se descarta. */
const EXPIRES_AFTER_DAYS = 14

const KEY = 'myfinance:comeback'

export interface PendingComeback {
  /** Días que pasó sin abrir la app */
  days: number
  /** Cuándo se detectó (ms) */
  at: number
}

/** Días completos entre la última vez que abrió la app y ahora; null si no hay dato o es del futuro. */
export function awayDays(lastSeenMs: number | null | undefined, nowMs: number): number | null {
  if (typeof lastSeenMs !== 'number' || !Number.isFinite(lastSeenMs) || lastSeenMs <= 0 || lastSeenMs > nowMs) return null
  return Math.floor((nowMs - lastSeenMs) / DAY)
}

/** ¿Este regreso merece regalo? Devuelve los días fuera, o null si no. */
export const comebackDays = (lastSeenMs: number | null | undefined, nowMs: number): number | null => {
  const d = awayDays(lastSeenMs, nowMs)
  return d !== null && d >= COMEBACK_AFTER_DAYS ? d : null
}

/** Lee el regalo pendiente (descarta el vencido o dañado). */
export function readComeback(nowMs: number): PendingComeback | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<PendingComeback>
    if (typeof p.days !== 'number' || typeof p.at !== 'number' || !Number.isFinite(p.days) || !Number.isFinite(p.at)) return null
    if (nowMs - p.at > EXPIRES_AFTER_DAYS * DAY) {
      localStorage.removeItem(KEY)
      return null
    }
    return { days: Math.max(COMEBACK_AFTER_DAYS, Math.min(Math.floor(p.days), 9999)), at: p.at }
  } catch {
    return null
  }
}

/** Anota el regreso al abrir la app. Si ya había uno sin reclamar, se queda ese (no se acumulan). */
export function noteComeback(lastSeenMs: number | null | undefined, nowMs: number): PendingComeback | null {
  const existing = readComeback(nowMs)
  if (existing) return existing
  const days = comebackDays(lastSeenMs, nowMs)
  if (days === null) return null
  const pending = { days, at: nowMs }
  try {
    localStorage.setItem(KEY, JSON.stringify(pending))
  } catch {
    /* sin almacenamiento */
  }
  return pending
}

export function clearComeback() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* sin almacenamiento */
  }
}
