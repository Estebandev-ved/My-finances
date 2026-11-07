import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Pocket, type Recurring, type Tx } from './db'

export const POCKET_COLORS = ['#e5253b', '#ff9f43', '#f5c542', '#2dd4a0', '#38bdf8', '#a78bfa', '#f472b6']

export const usePockets = () => useLiveQuery(() => db.pockets.orderBy('id').toArray())

const sum = (l: Tx[]) => l.reduce((s, t) => s + t.amount, 0)

/** Cuánto equivale al mes un ingreso que se repite. */
const monthly = (r: Recurring) => r.amount * (r.freq === 'weekly' ? 52 / 12 : r.freq === 'biweekly' ? 26 / 12 : 1)

/** Inicio del periodo del bolsillo: el mes, o la quincena (día 1 o día 16). */
export function pocketPeriodStart(p: Pick<Pocket, 'period'>, now = Date.now()) {
  const d = new Date(monthStart(now))
  if (p.period === 'half' && new Date(now).getDate() >= 16) d.setDate(16)
  return d.getTime()
}

/** Lo que el tope pesa en un mes (la quincena cuenta doble). */
export const monthlyLimit = (p: Pick<Pocket, 'limit' | 'period'>) => (p.limit ?? 0) * (p.period === 'half' ? 2 : 1)

export interface PocketStat {
  pocket: Pocket
  spent: number
  /** lo que queda del tope (negativo si se pasó) */
  left: number
  pct: number
}

export interface BudgetSummary {
  /** Lo que esperas recibir este mes: tus ingresos fijos, o lo ya recibido si es más */
  expected: number
  received: number
  /** Suma de los topes de tus bolsillos de gasto */
  planned: number
  /** Gasto total del mes */
  spent: number
  /** Lo que aún no le has dado a ningún bolsillo */
  toAssign: number
  spend: PocketStat[]
  save: Pocket[]
  /** Categorías con gasto este mes que ningún bolsillo cubre */
  loose: { category: string; spent: number }[]
}

export function monthStart(now = Date.now()) {
  const d = new Date(now)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Todo lo que necesita la pantalla de Presupuesto, calculado de una vez. */
export function summarize(pockets: Pocket[], txs: Tx[], recurring: Recurring[], now = Date.now()): BudgetSummary {
  const month = txs.filter((t) => t.date >= monthStart(now))
  const expenses = month.filter((t) => t.type === 'expense')
  const received = sum(month.filter((t) => t.type !== 'expense'))
  const fixed = recurring.filter((r) => r.active && r.type === 'income').reduce((s, r) => s + monthly(r), 0)
  const expected = Math.round(Math.max(received, fixed))

  const byCat = new Map<string, number>()
  for (const t of expenses) byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)

  const spend = pockets
    .filter((p) => p.kind === 'spend')
    .map((pocket) => {
      const from = pocketPeriodStart(pocket, now)
      const cats = pocket.categories ?? []
      const spent = pocket.period === 'half' ? sum(expenses.filter((t) => t.date >= from && cats.includes(t.category))) : cats.reduce((s, c) => s + (byCat.get(c) ?? 0), 0)
      const limit = pocket.limit ?? 0
      return { pocket, spent, left: limit - spent, pct: limit > 0 ? (spent / limit) * 100 : spent > 0 ? 100 : 0 }
    })
  const covered = new Set(spend.flatMap((s) => s.pocket.categories ?? []))
  const planned = spend.reduce((s, x) => s + monthlyLimit(x.pocket), 0)

  return {
    expected,
    received,
    planned,
    spent: sum(expenses),
    toAssign: expected - planned,
    spend,
    save: pockets.filter((p) => p.kind === 'save'),
    loose: [...byCat].filter(([c]) => !covered.has(c)).map(([category, spent]) => ({ category, spent })).sort((a, z) => z.spent - a.spent),
  }
}

export type PocketInput = Omit<Pocket, 'id' | 'createdAt'>

export const addPocket = (p: PocketInput) => db.pockets.add({ ...p, createdAt: Date.now() } as Pocket)
export const updatePocket = (id: number, p: Partial<PocketInput>) => db.pockets.update(id, p)
export const deletePocket = (id: number) => db.pockets.delete(id)

/** Aparta (+) o saca (−) plata de un bolsillo de ahorro. No mueve plata entre cuentas: es una reserva. */
export async function movePocketMoney(id: number, delta: number) {
  await db.transaction('rw', db.pockets, async () => {
    const p = await db.pockets.get(id)
    if (p) await db.pockets.update(id, { saved: Math.max(0, (p.saved ?? 0) + delta) })
  })
}
