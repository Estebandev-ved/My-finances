/**
 * Actividad de TODAS las personas registradas, con lo que la app ya guarda de cada cuenta (fecha de registro y última
 * vez que abrió la app). No usa cifras ni tiempo de uso: eso es solo de quienes lo aceptaron.
 */

const DAY = 86_400_000

export interface ActivityRow {
  name: string
  /** ms; null si la cuenta es vieja y no tiene fecha */
  createdAt: number | null
  lastSeen: number | null
}

export interface Retention {
  /** días desde el registro */
  day: 1 | 7 | 30
  /** personas con al menos esa antigüedad */
  eligible: number
  /** de ellas, cuántas volvieron a abrir la app pasado ese tiempo */
  kept: number
  pct: number | null
}

export interface ActivityReport {
  total: number
  active1: number
  active7: number
  active30: number
  new7: number
  new30: number
  retention: Retention[]
  /** registros por día en los últimos 14 días (el último es hoy) */
  signups14: number[]
  /** estuvieron activos pero llevan 4+ días sin entrar */
  drifting: { name: string; daysAway: number }[]
  /** se registraron hace 2+ días y nunca volvieron */
  neverBack: number
}

/** ¿Volvió a abrir la app al menos `days` días después de registrarse? (aproximado: solo se guarda la última visita) */
export const cameBack = (r: ActivityRow, days: number) => r.createdAt !== null && r.lastSeen !== null && r.lastSeen - r.createdAt >= days * DAY

export function activityReport(rows: ActivityRow[], now = Date.now()): ActivityReport {
  const age = (r: ActivityRow) => (r.createdAt === null ? null : now - r.createdAt)
  const within = (r: ActivityRow, days: number) => r.lastSeen !== null && now - r.lastSeen <= days * DAY

  const retention = ([1, 7, 30] as const).map((day): Retention => {
    const eligible = rows.filter((r) => (age(r) ?? -1) >= day * DAY)
    const kept = eligible.filter((r) => cameBack(r, day)).length
    return { day, eligible: eligible.length, kept, pct: eligible.length ? Math.round((kept / eligible.length) * 100) : null }
  })

  const signups14 = new Array<number>(14).fill(0)
  for (const r of rows) {
    if (r.createdAt === null) continue
    const back = Math.floor((now - r.createdAt) / DAY)
    if (back >= 0 && back < 14) signups14[13 - back]++
  }

  const drifting = rows
    .filter((r) => r.lastSeen !== null && now - r.lastSeen >= 4 * DAY && cameBack(r, 1))
    .map((r) => ({ name: r.name, daysAway: Math.floor((now - r.lastSeen!) / DAY) }))
    .sort((a, z) => z.daysAway - a.daysAway)

  return {
    total: rows.length,
    active1: rows.filter((r) => within(r, 1)).length,
    active7: rows.filter((r) => within(r, 7)).length,
    active30: rows.filter((r) => within(r, 30)).length,
    new7: rows.filter((r) => (age(r) ?? Infinity) <= 7 * DAY).length,
    new30: rows.filter((r) => (age(r) ?? Infinity) <= 30 * DAY).length,
    retention,
    signups14,
    drifting,
    neverBack: rows.filter((r) => (age(r) ?? -1) >= 2 * DAY && !cameBack(r, 1)).length,
  }
}
