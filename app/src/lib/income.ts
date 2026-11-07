import { useSyncExternalStore } from 'react'
import { PREFS_EVENT } from './avatar'
import type { Tx } from './db'

/** De dónde le entra la plata a la persona. Puede ser más de una. */
export type IncomeKind = 'salary' | 'allowance' | 'variable' | 'business' | 'freelance' | 'support'

export const INCOME_KINDS: { id: IncomeKind; label: string; hint: string }[] = [
  { id: 'salary', label: 'Sueldo fijo', hint: 'Me pagan lo mismo cada mes o cada quincena' },
  { id: 'allowance', label: 'Mesada', hint: 'Me dan una plata cada semana o cada mes' },
  { id: 'variable', label: 'Rebusque', hint: 'Lo que entra cambia: días buenos y días flojos' },
  { id: 'business', label: 'Mi negocio', hint: 'Vendo y de eso saco mi plata' },
  { id: 'freelance', label: 'Por proyectos', hint: 'Cobro por trabajo, cuando sale un cliente' },
  { id: 'support', label: 'Apoyo o subsidio', hint: 'Me ayudan familia, beca o un programa' },
]

/** Cada cuánto le llega la plata: de eso depende cómo se cuenta su "mes". */
export type Cycle = 'monthly' | 'biweekly' | 'weekly' | 'irregular'

export const CYCLES: { id: Cycle; label: string; hint: string }[] = [
  { id: 'monthly', label: 'Cada mes', hint: 'Un pago al mes' },
  { id: 'biweekly', label: 'Cada quincena', hint: 'Dos pagos al mes' },
  { id: 'weekly', label: 'Cada semana', hint: 'Un pago por semana' },
  { id: 'irregular', label: 'Cuando me salga', hint: 'Sin fecha fija' },
]

export interface Split {
  needs: number
  wants: number
  save: number
}

/** Maneras de repartir cada ingreso: necesidades, gustos y ahorro (suman 100). */
export const SPLITS: { id: string; label: string; hint: string; split: Split }[] = [
  { id: '50-30-20', label: '50 · 30 · 20', hint: 'La clásica', split: { needs: 50, wants: 30, save: 20 } },
  { id: '60-20-20', label: '60 · 20 · 20', hint: 'Más para lo necesario', split: { needs: 60, wants: 20, save: 20 } },
  { id: '40-20-40', label: '40 · 20 · 40', hint: 'Ahorro fuerte', split: { needs: 40, wants: 20, save: 40 } },
  { id: '70-20-10', label: '70 · 20 · 10', hint: 'Plata muy ajustada', split: { needs: 70, wants: 20, save: 10 } },
]

/** Cómo cuenta la persona su "mes" en el Inicio y el Coach: mes de calendario, quincenas (1–15 y 16–fin) o de pago a pago. */
export type PeriodView = 'month' | 'half' | 'pay'

export const PERIOD_VIEWS: { id: PeriodView; label: string }[] = [
  { id: 'month', label: 'Mes' },
  { id: 'half', label: 'Quincena' },
  { id: 'pay', label: 'Mi pago' },
]

export interface IncomeProfile {
  /** Cómo cuenta su periodo (por defecto, de pago a pago como antes) */
  view: PeriodView
  /** La persona ya contó cómo le entra la plata */
  chosen: boolean
  kinds: IncomeKind[]
  cycle: Cycle
  /** Mensual: [día]. Quincenal: [día, día]. Semanal: [día de la semana, 0 = domingo]. Día 31 = el último del mes. */
  payDays: number[]
  /** Cuánto le entra más o menos por ciclo (opcional) */
  typical: number | null
  split: Split
}

export const DEFAULT_INCOME: IncomeProfile = { view: 'pay', chosen: false, kinds: [], cycle: 'monthly', payDays: [1], typical: null, split: SPLITS[0].split }

const KEY = 'myfinance:income'

const int = (n: unknown, lo: number, hi: number, fallback: number) => (typeof n === 'number' && Number.isInteger(n) && n >= lo && n <= hi ? n : fallback)

/** Acepta solo valores válidos: lo que llegue de la nube o de un archivo no puede romper los cálculos. */
export function cleanIncome(raw: unknown): IncomeProfile {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<IncomeProfile>
  const cycle = CYCLES.some((c) => c.id === p.cycle) ? (p.cycle as Cycle) : 'monthly'
  const kinds = Array.isArray(p.kinds) ? p.kinds.filter((k): k is IncomeKind => INCOME_KINDS.some((x) => x.id === k)) : []
  const daysRaw = Array.isArray(p.payDays) ? p.payDays : []
  let payDays: number[]
  if (cycle === 'weekly') payDays = [int(daysRaw[0], 0, 6, 5)]
  else if (cycle === 'biweekly') payDays = [int(daysRaw[0], 1, 31, 15), int(daysRaw[1], 1, 31, 31)].sort((a, z) => a - z)
  else payDays = [int(daysRaw[0], 1, 31, 1)]
  const s = p.split as Partial<Split> | undefined
  const split = s && [s.needs, s.wants, s.save].every((n) => typeof n === 'number' && n >= 0 && n <= 100) && (s.needs as number) + (s.wants as number) + (s.save as number) === 100 ? (s as Split) : DEFAULT_INCOME.split
  const typical = typeof p.typical === 'number' && Number.isFinite(p.typical) && p.typical > 0 ? Math.round(p.typical) : null
  const view = PERIOD_VIEWS.some((v) => v.id === p.view) ? (p.view as PeriodView) : 'pay'
  return { view, chosen: !!p.chosen, kinds, cycle, payDays, typical, split }
}

function read(): IncomeProfile {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return cleanIncome(JSON.parse(raw))
  } catch {
    /* sin almacenamiento */
  }
  return DEFAULT_INCOME
}

let state = read()
const listeners = new Set<() => void>()

export function saveIncome(p: IncomeProfile) {
  state = cleanIncome({ ...p, chosen: true })
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
  window.dispatchEvent(new Event(PREFS_EVENT))
}

/** Cambia solo cómo se cuenta el periodo; no toca la fecha de pago ni marca el perfil como contado. */
export function setPeriodView(view: PeriodView) {
  state = cleanIncome({ ...state, view })
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
  window.dispatchEvent(new Event(PREFS_EVENT))
}

export const readIncome = () => state

/** Para el respaldo en la nube: cómo le entra la plata viaja con los datos de la persona. */
export const exportIncome = (): IncomeProfile => state
export function importIncome(s: unknown) {
  if (!s || typeof s !== 'object') return
  state = cleanIncome(s)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
}

export const useIncome = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => state,
  )

/* ───────────── Ciclo de pago ───────────── */

const DAY = 86_400_000

export interface CycleInfo {
  /** Primer instante del ciclo actual */
  start: number
  /** Primer instante del siguiente ciclo (cuando llega el próximo pago) */
  end: number
  prevStart: number
  /** Cuántos días dura este ciclo */
  days: number
  /** En qué día del ciclo va (1 = el día de pago) */
  dayIn: number
  daysLeft: number
  label: string
  /** Hay fecha de pago conocida (no es "cuando me salga") */
  hasPayday: boolean
}

const startOfDay = (ts: number) => {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Día `day` de un mes (el 31 se vuelve el último día de los meses más cortos). */
const payDate = (year: number, month: number, day: number) => new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate())).getTime()

const labelFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })

/** Las fechas de pago (en orden) alrededor de `now`: tres meses completos. */
function monthlyDates(now: number, days: number[]) {
  const d = new Date(now)
  const list: number[] = []
  for (const off of [-2, -1, 0, 1, 2]) for (const day of days) list.push(payDate(d.getFullYear(), d.getMonth() + off, day))
  return [...new Set(list)].sort((a, z) => a - z)
}

/** El ciclo de pago de la persona: de una fecha de pago a la siguiente (el mes calendario si no tiene fecha). */
export function cycleOf(p: IncomeProfile, now = Date.now()): CycleInfo {
  const today = startOfDay(now)
  let dates: number[]
  const hasPayday = p.chosen && p.cycle !== 'irregular'

  if (hasPayday && p.cycle === 'weekly') {
    const weekday = p.payDays[0] ?? 5
    let start = today
    while (new Date(start).getDay() !== weekday) start -= DAY
    dates = [start - 7 * DAY, start, start + 7 * DAY]
  } else if (hasPayday) {
    dates = monthlyDates(now, p.cycle === 'biweekly' ? p.payDays : [p.payDays[0] ?? 1])
  } else {
    dates = monthlyDates(now, [1])
  }

  let i = dates.length - 1
  while (i > 0 && dates[i] > today) i--
  const start = dates[i]
  const end = dates[i + 1] ?? start + 30 * DAY
  const prevStart = dates[i - 1] ?? start - 30 * DAY
  const days = Math.max(1, Math.round((end - start) / DAY))
  const dayIn = Math.min(days, Math.floor((today - start) / DAY) + 1)
  const lastDay = end - DAY
  return { start, end, prevStart, days, dayIn, daysLeft: days - dayIn, label: `Del ${labelFmt.format(start)} al ${labelFmt.format(lastDay)}`, hasPayday }
}

/**
 * El periodo que la persona quiere ver: mes de calendario, quincena (1–15 y 16–fin) o su ciclo de pago.
 * El conteo para "tu próximo pago" sigue usando `cycleOf`; esto es solo para ingresos, gastos y consejos.
 */
export function periodOf(p: IncomeProfile, now = Date.now()): CycleInfo {
  if (p.view === 'month') return cycleOf({ ...p, chosen: false }, now)
  if (p.view === 'half') return cycleOf({ ...p, chosen: true, cycle: 'biweekly', payDays: [1, 16] }, now)
  return cycleOf(p, now)
}

/* ───────────── Qué tan estable es lo que entra ───────────── */

export interface CycleTotal {
  start: number
  label: string
  income: number
  expense: number
}

/** Ingresos y gastos de los últimos ciclos (el más viejo primero). Deja por fuera ventas e insumos de negocios. */
export function recentCycles(txs: Tx[], p: IncomeProfile, count = 6, now = Date.now()): CycleTotal[] {
  const out: CycleTotal[] = []
  let cur = cycleOf(p, now)
  for (let i = 0; i < count; i++) {
    const inRange = txs.filter((t) => t.date >= cur.start && t.date < cur.end && t.date <= now)
    out.unshift({
      start: cur.start,
      label: labelFmt.format(cur.start),
      income: inRange.filter((t) => t.type !== 'expense').reduce((s, t) => s + t.amount, 0),
      expense: inRange.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    })
    cur = cycleOf(p, cur.start - DAY)
  }
  return out
}

export interface Stability {
  /** Ciclos con ingresos que se usaron */
  n: number
  average: number
  /** Lo mínimo que casi siempre entra: la base segura */
  base: number
  max: number
  label: 'estable' | 'variable' | 'muy variable'
  /** Cuántos meses de gastos conviene tener guardados */
  cushionMonths: number
  avgExpense: number
}

/** Qué tan parejo entra la plata. Con menos de 2 ciclos con ingresos no se puede saber (null). */
export function stability(cycles: CycleTotal[]): Stability | null {
  const withIncome = cycles.filter((c) => c.income > 0)
  if (withIncome.length < 2) return null
  const values = withIncome.map((c) => c.income)
  const average = values.reduce((s, v) => s + v, 0) / values.length
  const min = Math.min(...values)
  const max = Math.max(...values)
  const spread = average > 0 ? (max - min) / average : 0
  const label = spread < 0.15 ? 'estable' : spread < 0.6 ? 'variable' : 'muy variable'
  const exp = cycles.filter((c) => c.expense > 0)
  const avgExpense = exp.length ? exp.reduce((s, c) => s + c.expense, 0) / exp.length : 0
  return { n: values.length, average: Math.round(average), base: Math.round(min), max: Math.round(max), label, cushionMonths: label === 'estable' ? 3 : label === 'variable' ? 4 : 6, avgExpense: Math.round(avgExpense) }
}

/** Cómo repartir un ingreso según el reparto elegido. */
export const splitAmounts = (amount: number, s: Split) => ({ needs: Math.round((amount * s.needs) / 100), wants: Math.round((amount * s.wants) / 100), save: Math.round((amount * s.save) / 100) })

export const isFlexible = (p: IncomeProfile) => p.kinds.some((k) => k === 'variable' || k === 'freelance' || k === 'business') || p.cycle === 'irregular'
