import type { Tx } from './db'

export interface MonthTotals {
  /** AAAA-MM */
  key: string
  income: number
  expense: number
  count: number
  /** Categoría donde más se gastó */
  topCategory: string | null
  topAmount: number
}

const pad = (n: number) => String(n).padStart(2, '0')
/** AAAA-MM de una fecha, en hora de Colombia (UTC-5). */
export const monthKey = (ms: number) => new Date(ms - 5 * 3_600_000).toISOString().slice(0, 7)

/** Mes anterior de una clave AAAA-MM. */
export function prevMonthKey(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`
}

/** Totales de un mes. Los ingresos incluyen ventas; no entra el rastro de préstamos ni los traslados. */
export function monthTotals(txs: Pick<Tx, 'type' | 'amount' | 'date' | 'category'>[], key: string): MonthTotals {
  const inMonth = txs.filter((t) => monthKey(t.date) === key)
  const byCat = new Map<string, number>()
  for (const t of inMonth) if (t.type === 'expense') byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)
  const top = [...byCat].sort((a, z) => z[1] - a[1])[0]
  return {
    key,
    income: inMonth.filter((t) => t.type !== 'expense').reduce((s, t) => s + t.amount, 0),
    expense: inMonth.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    count: inMonth.length,
    topCategory: top?.[0] ?? null,
    topAmount: top?.[1] ?? 0,
  }
}

export interface MonthClose {
  last: MonthTotals
  before: MonthTotals
  /** Lo que sobró (o faltó) el mes pasado */
  net: number
  /** Cambio del gasto frente al mes anterior, en %; null si no hay con qué comparar */
  expenseChange: number | null
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const monthName = (key: string) => MONTHS[Number(key.split('-')[1]) - 1] ?? key

/**
 * Cierre del mes que acaba de pasar, solo durante los primeros 7 días del mes y si hubo movimientos (5 o más).
 * Devuelve null el resto del tiempo.
 */
export function monthClose(txs: Pick<Tx, 'type' | 'amount' | 'date' | 'category'>[], now: number): MonthClose | null {
  const today = new Date(now - 5 * 3_600_000)
  if (today.getUTCDate() > 7) return null
  const last = monthTotals(txs, prevMonthKey(monthKey(now)))
  if (last.count < 5) return null
  const before = monthTotals(txs, prevMonthKey(last.key))
  return {
    last,
    before,
    net: last.income - last.expense,
    expenseChange: before.expense > 0 ? Math.round(((last.expense - before.expense) / before.expense) * 100) : null,
  }
}
