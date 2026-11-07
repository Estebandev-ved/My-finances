import type { UsageSummary } from './usage'

/** Reporte de uso del grupo para el panel de admin y predicciones sencillas (sin IA: promedios y tendencias). */

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0)
const r1 = (n: number) => Math.round(n * 10) / 10

export interface UsageRow {
  name: string
  usage: UsageSummary
  /** última vez que abrió la app (ms) */
  seen: number | null
}

export type Risk = 'alto' | 'medio' | 'bajo'

export interface UserUsage {
  name: string
  /** minutos por día, promedio de los últimos 7 días */
  perDay7: number
  /** minutos por día, promedio de los 7 días anteriores */
  perDayPrev7: number
  /** hora (0–23) en que más usa la app */
  peakHour: number | null
  sessions7: number
  /** días sin abrir la app */
  daysAway: number | null
  risk: Risk
}

/** Riesgo de que deje de usar la app: lleva días sin abrirla o su uso cayó a menos de la mitad. */
export function churnRisk(perDay7: number, perDayPrev7: number, daysAway: number | null): Risk {
  if (daysAway !== null && daysAway >= 7) return 'alto'
  if (perDayPrev7 >= 2 && perDay7 < perDayPrev7 * 0.5) return 'alto'
  if ((daysAway !== null && daysAway >= 4) || (perDayPrev7 >= 2 && perDay7 < perDayPrev7 * 0.8)) return 'medio'
  return 'bajo'
}

export function peakOf(values: number[]): number | null {
  if (!values.some((v) => v > 0)) return null
  return values.indexOf(Math.max(...values))
}

export function userUsage(row: UsageRow, now = Date.now()): UserUsage {
  const d = row.usage.days14
  const perDay7 = r1(sum(d.slice(7)) / 7)
  const perDayPrev7 = r1(sum(d.slice(0, 7)) / 7)
  const daysAway = row.seen === null ? null : Math.max(0, Math.floor((now - row.seen) / 86_400_000))
  return { name: row.name, perDay7, perDayPrev7, peakHour: peakOf(row.usage.hours), sessions7: row.usage.sessions7, daysAway, risk: churnRisk(perDay7, perDayPrev7, daysAway) }
}

export const SLOTS = [
  { k: 'Madrugada', from: 0, to: 5 },
  { k: 'Mañana', from: 6, to: 11 },
  { k: 'Tarde', from: 12, to: 17 },
  { k: 'Noche', from: 18, to: 23 },
] as const

export interface UsageReport {
  n: number
  /** minutos por persona al día (últimos 7 días) */
  avgPerDay: number | null
  avgSessions7: number | null
  hours: number[]
  week: number[]
  peakHour: number | null
  peakWeekday: number | null
  /** % del tiempo total por franja del día */
  slots: { k: string; pct: number }[]
  screens: { k: string; m: number }[]
  /** minutos por persona al día, de los últimos 14 días (para la gráfica) */
  trend: { d: number; m: number }[]
  /** tendencia: cambio % de los últimos 7 días contra los 7 anteriores; null si no hay base */
  change: number | null
  /** cuánto se espera por persona al día la próxima semana si la tendencia sigue (limitado a ±40 %) */
  forecast: number | null
  atRisk: UserUsage[]
  users: UserUsage[]
}

export function aggregateUsage(rows: UsageRow[], now = Date.now()): UsageReport {
  const n = rows.length
  const users = rows.map((r) => userUsage(r, now)).sort((a, z) => z.perDay7 - a.perDay7)
  const hours = new Array<number>(24).fill(0)
  const week = new Array<number>(7).fill(0)
  const trend = new Array<number>(14).fill(0)
  const screens = new Map<string, number>()
  for (const { usage } of rows) {
    usage.hours.forEach((v, i) => (hours[i] += v))
    usage.week.forEach((v, i) => (week[i] += v))
    usage.days14.forEach((v, i) => (trend[i] += v))
    for (const s of usage.screens) screens.set(s.k, (screens.get(s.k) ?? 0) + s.m)
  }
  const total = sum(hours)
  const last = sum(trend.slice(7))
  const before = sum(trend.slice(0, 7))
  const change = before > 0 ? Math.round(((last - before) / before) * 100) : null

  return {
    n,
    avgPerDay: n ? r1(last / 7 / n) : null,
    avgSessions7: n ? r1(sum(rows.map((r) => r.usage.sessions7)) / n) : null,
    hours: hours.map(r1),
    week: week.map(r1),
    peakHour: peakOf(hours),
    peakWeekday: peakOf(week),
    slots: SLOTS.map((s) => ({ k: s.k, pct: total > 0 ? Math.round((sum(hours.slice(s.from, s.to + 1)) / total) * 100) : 0 })),
    screens: [...screens.entries()]
      .sort((a, z) => z[1] - a[1])
      .slice(0, 6)
      .map(([k, m]) => ({ k, m: r1(m) })),
    trend: trend.map((m, d) => ({ d, m: n ? r1(m / n) : 0 })),
    change,
    forecast: n && change !== null ? r1((last / 7 / n) * (1 + Math.max(-0.4, Math.min(0.4, change / 100)))) : null,
    atRisk: users.filter((u) => u.risk !== 'bajo').sort((a, z) => (a.risk === z.risk ? 0 : a.risk === 'alto' ? -1 : 1)),
    users,
  }
}

export const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? ' am' : ' pm'}`
export const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
export const SCREEN_NAMES: Record<string, string> = {
  inicio: 'Inicio',
  movimientos: 'Movimientos',
  nuevo: 'Anotar',
  ahorro: 'Ahorro',
  presupuesto: 'Presupuesto',
  metas: 'Metas',
  negocios: 'Negocios',
  mas: 'Más (logros, mundo…)',
  otra: 'Otras',
}
