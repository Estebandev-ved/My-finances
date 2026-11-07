import { db } from './db'

/**
 * Cifras resumidas (sin movimientos individuales) que el servicio de correo usa para armar el resumen
 * semanal, el cierre de mes, la racha y las alertas de presupuesto. Solo las lee el servicio de envío.
 */
export interface MailDigest {
  /** Días (AAAA-MM-DD) de los últimos 45 en que se registró algo */
  days: string[]
  week: { spent: number; income: number; prevSpent: number; count: number; topCat: string; topAmount: number }
  months: { key: string; income: number; expense: number; count: number; topCat: string; topAmount: number }[]
  budgets: { category: string; spent: number; limit: number }[]
}

const DAY = 86_400_000
const dayKey = (ms: number) => new Date(ms).toLocaleDateString('en-CA')
const monthKey = (ms: number) => dayKey(ms).slice(0, 7)

function top(txs: { category: string; amount: number }[]) {
  const by = new Map<string, number>()
  for (const t of txs) by.set(t.category, (by.get(t.category) ?? 0) + t.amount)
  const [topCat, topAmount] = [...by.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
  return { topCat, topAmount }
}

export async function buildDigest(now = Date.now()): Promise<MailDigest> {
  const prevMonthStart = new Date(now)
  prevMonthStart.setMonth(prevMonthStart.getMonth() - 1, 1)
  prevMonthStart.setHours(0, 0, 0, 0)
  const since = Math.min(prevMonthStart.getTime(), now - 45 * DAY)
  const [txs, budgets] = await Promise.all([db.transactions.where('date').between(since, now, true, true).toArray(), db.budgets.toArray()])
  const isExpense = (t: { type: string }) => t.type === 'expense'
  const isIncome = (t: { type: string }) => t.type !== 'expense'

  const days = [...new Set(txs.filter((t) => t.date >= now - 45 * DAY).map((t) => dayKey(t.date)))]

  const inWeek = txs.filter((t) => t.date > now - 7 * DAY)
  const prevWeek = txs.filter((t) => t.date <= now - 7 * DAY && t.date > now - 14 * DAY)
  const sum = (list: typeof txs) => list.reduce((s, t) => s + t.amount, 0)
  const weekExpenses = inWeek.filter(isExpense)
  const week = {
    spent: sum(weekExpenses),
    income: sum(inWeek.filter(isIncome)),
    prevSpent: sum(prevWeek.filter(isExpense)),
    count: inWeek.length,
    ...top(weekExpenses),
  }

  const thisKey = monthKey(now)
  const prevKey = monthKey(prevMonthStart.getTime())
  const months = [prevKey, thisKey].map((key) => {
    const list = txs.filter((t) => monthKey(t.date) === key)
    return { key, income: sum(list.filter(isIncome)), expense: sum(list.filter(isExpense)), count: list.length, ...top(list.filter(isExpense)) }
  })

  const monthSpent = new Map<string, number>()
  for (const t of txs) if (isExpense(t) && monthKey(t.date) === thisKey) monthSpent.set(t.category, (monthSpent.get(t.category) ?? 0) + t.amount)
  return {
    days,
    week,
    months,
    budgets: budgets.map((b) => ({ category: b.category, spent: monthSpent.get(b.category) ?? 0, limit: b.limit })),
  }
}
