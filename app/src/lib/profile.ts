import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Goal, type Tx } from './db'
import { monthlyRates, streaks } from './game'

const DAY = 86_400_000
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

export interface ProfileStats {
  /** Primer movimiento anotado (ms) y días desde entonces */
  since: number | null
  daysSince: number
  movements: number
  activeDays: number
  streak: number
  bestStreak: number
  /** Todo el historial */
  totalIncome: number
  totalExpense: number
  /** Mes en curso */
  monthIncome: number
  monthExpense: number
  monthRate: number | null
  /** Promedio y mejor mes (% de ahorro) entre los meses con ingresos */
  avgRate: number | null
  bestRate: number | null
  bestMonth: string | null
  /** Gasto promedio por día en los últimos 30 días */
  dailySpend: number
  topCategories: { category: string; amount: number; pct: number }[]
  /** Día de la semana en que más gastas (por monto), si hay datos suficientes */
  priciestWeekday: string | null
  biggestExpense: { category: string; amount: number; date: number } | null
  goals: { total: number; done: number; pct: number | null; saved: number }
}

const sum = (list: Tx[]) => list.reduce((s, t) => s + t.amount, 0)

/** Todas las cifras del perfil salen de los movimientos y metas guardados en el teléfono. */
export function computeProfile(txs: Tx[], goals: Goal[], now: number): ProfileStats {
  const past = txs.filter((t) => t.date <= now)
  const expenses = past.filter((t) => t.type === 'expense')
  const incomes = past.filter((t) => t.type !== 'expense')
  const { current, best, activeDays } = streaks(past, now)
  const first = past.length ? Math.min(...past.map((t) => t.date)) : null

  const monthStart = new Date(now)
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const month = past.filter((t) => t.date >= monthStart.getTime())
  const monthIncome = sum(month.filter((t) => t.type !== 'expense'))
  const monthExpense = sum(month.filter((t) => t.type === 'expense'))

  const rates = monthlyRates(past)
  const bestOne = rates.reduce<(typeof rates)[number] | null>((b, r) => (!b || r.rate > b.rate ? r : b), null)

  const last30 = expenses.filter((t) => t.date > now - 30 * DAY)
  const byCat = new Map<string, number>()
  for (const t of last30) byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)
  const total30 = sum(last30)
  const topCategories = [...byCat]
    .sort((a, z) => z[1] - a[1])
    .slice(0, 3)
    .map(([category, amount]) => ({ category, amount, pct: total30 > 0 ? Math.round((amount / total30) * 100) : 0 }))

  // Con menos de 10 gastos el "día más caro" sería puro azar
  let priciestWeekday: string | null = null
  if (expenses.length >= 10) {
    const byDay = new Array<number>(7).fill(0)
    for (const t of expenses) byDay[new Date(t.date).getDay()] += t.amount
    priciestWeekday = WEEKDAYS[byDay.indexOf(Math.max(...byDay))]
  }

  const big = expenses.reduce<Tx | null>((b, t) => (!b || t.amount > b.amount ? t : b), null)
  const target = goals.reduce((s, g) => s + g.target, 0)

  return {
    since: first,
    daysSince: first === null ? 0 : Math.max(1, Math.floor((now - first) / DAY) + 1),
    movements: past.length,
    activeDays,
    streak: current,
    bestStreak: best,
    totalIncome: sum(incomes),
    totalExpense: sum(expenses),
    monthIncome,
    monthExpense,
    monthRate: monthIncome > 0 ? Math.round(((monthIncome - monthExpense) / monthIncome) * 100) : null,
    avgRate: rates.length ? Math.round(rates.reduce((s, r) => s + r.rate, 0) / rates.length) : null,
    bestRate: bestOne?.rate ?? null,
    bestMonth: bestOne?.month ?? null,
    dailySpend: Math.round(total30 / 30),
    topCategories,
    priciestWeekday,
    biggestExpense: big ? { category: big.category, amount: big.amount, date: big.date } : null,
    goals: {
      total: goals.length,
      done: goals.filter((g) => g.target > 0 && g.saved >= g.target).length,
      pct: target > 0 ? Math.round((goals.reduce((s, g) => s + Math.min(g.saved, g.target), 0) / target) * 100) : null,
      saved: goals.reduce((s, g) => s + g.saved, 0),
    },
  }
}

/** Estadísticas del perfil en vivo (undefined mientras cargan los datos). */
export function useProfileStats(now: number): ProfileStats | undefined {
  return useLiveQuery(async () => {
    const [txs, goals] = await Promise.all([db.transactions.toArray(), db.goals.toArray()])
    return computeProfile(txs, goals, now)
  }, [now])
}
