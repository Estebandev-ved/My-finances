import type { Tx } from './db'

/**
 * Evolución de tus ingresos y proyección a 3 años. Pura (sin base de datos ni reloj).
 * Cuenta lo que te entra: ingresos y ventas. Es una simulación en pesos de hoy (sin inflación ni intereses),
 * no una promesa ni una recomendación de inversión.
 */

type Row = Pick<Tx, 'type' | 'amount' | 'date'>

const DAY = 86_400_000
export const HORIZON_MONTHS = 36
/** Tope de crecimiento mensual que se proyecta, para no ilusionar con un salto que no se repite */
export const MAX_MONTHLY_GROWTH = 0.03

const monthKey = (ts: number) => {
  const d = new Date(ts)
  return d.getFullYear() * 12 + d.getMonth()
}

export interface MonthTotal {
  /** Meses desde el año 0 (año*12+mes) */
  key: number
  total: number
}

/** Ingresos por mes calendario, desde el primer mes con plata hasta el actual (los meses vacíos cuentan 0). */
export function monthlyIncomeSeries(txs: Row[], now: number): MonthTotal[] {
  const by = new Map<number, number>()
  for (const t of txs) {
    if (t.type === 'expense' || t.date > now) continue
    by.set(monthKey(t.date), (by.get(monthKey(t.date)) ?? 0) + t.amount)
  }
  if (!by.size) return []
  const first = Math.min(...by.keys())
  const last = monthKey(now)
  const out: MonthTotal[] = []
  for (let k = first; k <= last; k++) out.push({ key: k, total: by.get(k) ?? 0 })
  return out
}

export interface Milestone {
  /** Qué ventana: el mejor día, los últimos 7 días o los últimos 30 */
  window: 'day' | 'week' | 'month'
  /** Lo ganado en esa ventana */
  amount: number
  /** Cuánto tiempo (en meses) te tomaba ganar eso con tu ingreso de antes */
  oldMonths: number
}

export interface IncomeGrowth {
  /** Promedio mensual de tus primeros meses */
  before: number
  /** Promedio mensual de tus últimos meses cerrados */
  now: number
  /** Cambio porcentual (0,25 = +25 %) */
  change: number
  /** Meses con datos (contando el actual) */
  months: number
  /** Pocos meses de datos: la lectura es una pista, no una conclusión */
  lowData: boolean
  /** Ingreso mensual de referencia para proyectar */
  typical: number
  /** Crecimiento mensual usado en el escenario "sigo creciendo" (0 si no hay) */
  monthlyGrowth: number
  /** 3 años con el mismo ingreso de hoy */
  flat3y: number
  /** 3 años si el ritmo de crecimiento sigue (con tope) */
  growing3y: number
  milestone: Milestone | null
}

/** Suma de 36 meses con ingreso `m` que crece `g` cada mes (g = 0 → plano). */
export function projectSum(m: number, g: number, months = HORIZON_MONTHS): number {
  let sum = 0
  for (let k = 1; k <= months; k++) sum += m * Math.pow(1 + g, k - 1)
  return sum
}

function sumSince(txs: Row[], from: number, now: number) {
  return txs.reduce((s, t) => (t.type !== 'expense' && t.date > from && t.date <= now ? s + t.amount : s), 0)
}

function bestDay(txs: Row[], from: number, now: number) {
  const by = new Map<number, number>()
  for (const t of txs) {
    if (t.type === 'expense' || t.date <= from || t.date > now) continue
    const d = new Date(t.date)
    const k = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    by.set(k, (by.get(k) ?? 0) + t.amount)
  }
  return Math.max(0, ...by.values())
}

export function analyzeIncome(txs: Row[], now: number): IncomeGrowth | null {
  const series = monthlyIncomeSeries(txs, now)
  if (!series.length) return null
  const closed = series.slice(0, -1) // el mes en curso aún está a medias
  const current = series[series.length - 1].total

  let before = 0
  let recent = 0
  let change = 0
  let growth = 0
  if (closed.length >= 2) {
    const b = Math.min(3, Math.floor(closed.length / 2))
    const r = Math.min(3, closed.length - b)
    const avg = (xs: MonthTotal[]) => xs.reduce((s, x) => s + x.total, 0) / xs.length
    before = avg(closed.slice(0, b))
    recent = avg(closed.slice(-r))
    if (before > 0) {
      change = (recent - before) / before
      const dist = closed.length - r + (r - 1) / 2 - (b - 1) / 2
      if (recent > before && dist >= 1) growth = Math.min(MAX_MONTHLY_GROWTH, Math.pow(recent / before, 1 / dist) - 1)
    }
  } else {
    recent = closed.length === 1 ? closed[0].total : current
    before = recent
  }

  const typical = recent > 0 ? recent : current
  if (typical <= 0) return null

  // "Lo que hoy ganas en poco tiempo, antes te tomaba…": solo si de verdad subió tu ingreso
  let milestone: Milestone | null = null
  if (before > 0 && closed.length >= 2 && recent / before >= 1.25) {
    const ratio = recent / before
    const wins: { window: Milestone['window']; amount: number }[] = [
      { window: 'day', amount: bestDay(txs, now - 30 * DAY, now) },
      { window: 'week', amount: sumSince(txs, now - 7 * DAY, now) },
      { window: 'month', amount: sumSince(txs, now - 30 * DAY, now) },
    ]
    const need = ratio >= 1.5 ? 2 : 1.25
    const hit = wins.find((w) => (ratio >= 1.5 || w.window === 'month') && w.amount / before >= need)
    if (hit) milestone = { window: hit.window, amount: hit.amount, oldMonths: hit.amount / before }
  }

  return {
    before,
    now: recent,
    change,
    months: series.length,
    lowData: series.length < 3,
    typical,
    monthlyGrowth: growth,
    flat3y: projectSum(typical, 0),
    growing3y: projectSum(typical, growth),
    milestone,
  }
}

/** "3 días", "5 meses", "2,5 años": tiempo legible a partir de meses. */
export function humanSpan(months: number): string {
  if (months < 1) {
    const d = Math.max(1, Math.round(months * 30))
    return d === 1 ? '1 día' : `${d} días`
  }
  if (months < 1.5) return '1 mes'
  if (months < 24) return `${Math.round(months)} meses`
  const y = Math.round((months / 12) * 10) / 10
  return `${String(y).replace('.', ',')} años`
}

export const WINDOW_TEXT: Record<Milestone['window'], string> = {
  day: 'tu mejor día de este mes',
  week: 'esta semana',
  month: 'estos 30 días',
}

/** Cuánto sería a 3 años apartando un porcentaje de lo que ganas hoy. */
export const saveIn3Years = (typical: number, pct: number) => projectSum(typical * pct, 0)
