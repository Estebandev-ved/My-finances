import type { Account, Business, Tx } from './db'
import { viewOf } from './business'
import type { Reminder } from './reminders'
import { addTx } from './transactions'

const DAY = 86_400_000

/** Desde esta hora (local) tiene sentido preguntar cuánto se vendió hoy. */
export const SALES_ASK_HOUR = 18

/**
 * Recordatorio de la tarde: "¿cuánto vendiste hoy?" para cada negocio que está en marcha (tuvo ventas o costos
 * en los últimos 7 días) y todavía no tiene ninguna venta anotada hoy. Solo avisa dentro de la app (nivel info).
 */
export function salesReminders(businesses: Business[], txs: Tx[], now: number): Reminder[] {
  if (new Date(now).getHours() < SALES_ASK_HOUR) return []
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const startToday = today.getTime()
  const out: Reminder[] = []
  for (const b of businesses) {
    const v = viewOf(b)
    const mine = txs.filter((t) => t.category === v.saleCat || t.category === v.costCat)
    const active = mine.some((t) => t.date >= now - 7 * DAY)
    const soldToday = mine.some((t) => (t.type === 'sale' || t.type === 'income') && t.category === v.saleCat && t.date >= startToday)
    if (active && !soldToday) {
      out.push({ id: `sales-${b.id}`, kind: 'sales', level: 'info', title: `¿Cuánto vendiste hoy en ${v.label}?`, detail: 'Anota el total del día en un toque', to: '/negocios' })
    }
  }
  return out
}


/**
 * Venta del día: en vez de anotar cada producto vendido, se anota lo que se vendió en total ese día.
 * Es un solo movimiento de venta (suma a la cuenta elegida y a las ventas del negocio).
 */
export type SaleDay = 'today' | 'yesterday' | 'before'

export const SALE_DAYS: { id: SaleDay; label: string }[] = [
  { id: 'today', label: 'Hoy' },
  { id: 'yesterday', label: 'Ayer' },
  { id: 'before', label: 'Antier' },
]

/** Mediodía (hora local) del día elegido; hoy conserva la hora actual. */
export function saleDate(day: SaleDay, now: number): number {
  if (day === 'today') return now
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  return d.getTime() - (day === 'yesterday' ? 1 : 2) * DAY
}

/** La cuenta que se propone: una del negocio si hay, si no el efectivo, si no la primera. */
export function defaultSaleAccount<T extends Pick<Account, 'kind' | 'owner'>>(accounts: T[]): T | undefined {
  return accounts.find((a) => a.owner === 'business') ?? accounts.find((a) => a.kind === 'cash') ?? accounts[0]
}

export async function addDaySale(saleCat: string, amount: number, accountId: number, day: SaleDay, now = Date.now()) {
  return addTx({ type: 'sale', amount: Math.round(amount), category: saleCat, accountId, note: 'Ventas del día', date: saleDate(day, now) })
}

export type ProfitNote =
  /** Hay costos pero ninguna venta anotada: lo más probable es que falten las ventas, no que se esté perdiendo */
  | { kind: 'no-sales'; costs: number }
  /** Hay ventas pero aún no cubren lo invertido en insumos */
  | { kind: 'recovering'; missing: number }
  | null

/** Qué decirle a la persona cuando la ganancia del periodo sale negativa, sin asustarla. */
export function profitNote(sales: number, costs: number): ProfitNote {
  if (costs <= 0) return null
  if (sales <= 0) return { kind: 'no-sales', costs }
  if (sales < costs) return { kind: 'recovering', missing: costs - sales }
  return null
}
