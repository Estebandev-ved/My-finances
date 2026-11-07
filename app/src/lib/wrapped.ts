import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Tx } from './db'

const DAY = 86_400_000

export interface Wrapped {
  spent: number
  income: number
  prevSpent: number
  /** Cambio del gasto frente a la semana anterior, en %; null si no hay semana anterior */
  change: number | null
  topCats: { name: string; amount: number; share: number }[]
  priciestDay: { label: string; amount: number } | null
  biggest: { label: string; amount: number } | null
  /** Los últimos 7 días, del más viejo a hoy: ¿anotó algo ese día? */
  days: boolean[]
  daysLogged: number
  txCount: number
  perDay: number
}

const weekday = new Intl.DateTimeFormat('es-CO', { weekday: 'long' })
const startOfDay = (ts: number) => {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Resume los últimos 7 días de la plata personal (sin ventas ni insumos de negocios). */
export function buildWrapped(txs: Tx[], businessNames: string[], now = Date.now()): Wrapped {
  const biz = new Set(businessNames.flatMap((n) => [n, `Insumos ${n.toLowerCase()}`]))
  const mine = txs.filter((t) => t.type !== 'sale' && !biz.has(t.category) && t.date <= now)
  const from = startOfDay(now) - 6 * DAY
  const week = mine.filter((t) => t.date >= from)
  const prev = mine.filter((t) => t.date >= from - 7 * DAY && t.date < from)
  const exp = week.filter((t) => t.type === 'expense')
  const sum = (l: Tx[]) => l.reduce((s, t) => s + t.amount, 0)
  const spent = sum(exp)
  const prevSpent = sum(prev.filter((t) => t.type === 'expense'))

  const byCat = new Map<string, number>()
  for (const t of exp) byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)
  const topCats = [...byCat].sort((a, z) => z[1] - a[1]).slice(0, 3).map(([name, amount]) => ({ name, amount, share: spent > 0 ? amount / spent : 0 }))

  const byDay = new Map<number, number>()
  for (const t of exp) byDay.set(startOfDay(t.date), (byDay.get(startOfDay(t.date)) ?? 0) + t.amount)
  const top = [...byDay].sort((a, z) => z[1] - a[1])[0]
  const big = [...exp].sort((a, z) => z.amount - a.amount)[0]

  const days = Array.from({ length: 7 }, (_, i) => week.some((t) => startOfDay(t.date) === from + i * DAY))

  return {
    spent,
    income: sum(week.filter((t) => t.type === 'income')),
    prevSpent,
    change: prevSpent > 0 ? Math.round(((spent - prevSpent) / prevSpent) * 100) : null,
    topCats,
    priciestDay: top ? { label: cap(weekday.format(top[0])), amount: top[1] } : null,
    biggest: big ? { label: big.note?.trim() || big.category, amount: big.amount } : null,
    days,
    daysLogged: days.filter(Boolean).length,
    txCount: week.length,
    perDay: Math.round(spent / 7),
  }
}

/** El resumen de la semana en vivo (undefined mientras carga). */
export function useWrapped(): Wrapped | undefined {
  return useLiveQuery(async () => {
    const [txs, businesses] = await Promise.all([db.transactions.toArray(), db.businesses.toArray()])
    return buildWrapped(
      txs,
      businesses.map((b) => b.name),
    )
  })
}
