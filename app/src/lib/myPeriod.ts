import type { Account, Business, Tx } from './db'
import { periodOf, type IncomeProfile } from './income'

/**
 * ¿Es plata personal? Los negocios (ventas, insumos y cuentas del negocio) se miran aparte.
 * Es la misma regla que usa el Coach, para que el Inicio y el Coach hablen de la misma plata.
 */
export function personalFilter(accounts: Pick<Account, 'id' | 'owner'>[], businesses: Pick<Business, 'name'>[]) {
  const bizCats = new Set(businesses.flatMap((b) => [b.name, `Insumos ${b.name.toLowerCase()}`]))
  const bizAccounts = new Set(accounts.filter((a) => a.owner === 'business').map((a) => a.id))
  return (t: Tx) => t.type !== 'sale' && !bizCats.has(t.category) && !bizAccounts.has(t.accountId)
}

export interface PeriodSummary {
  /** "mes", "quincena" o "semana", según cada cuánto te pagan */
  word: 'mes' | 'quincena' | 'semana'
  start: number
  /** "Del 16 oct al 15 nov": solo si hay fecha de pago conocida (si no, es el mes de calendario y no hace falta) */
  rangeLabel: string | null
  income: number
  incomeCount: number
  expense: number
  /** De lo gastado, lo que marcaste "de una sola vez" */
  oneOffExpense: number
  /** Lo del negocio en el mismo periodo (no se mezcla con lo personal) */
  business: { income: number; expense: number; count: number }
}

/**
 * Lo del periodo actual (tu ciclo de pago: mes, quincena o semana), separando lo personal de lo del negocio.
 * Sin fecha de pago conocida, el periodo es el mes de calendario.
 */
export function summarizePeriod(txs: Tx[], accounts: Pick<Account, 'id' | 'owner'>[], businesses: Pick<Business, 'name'>[], profile: IncomeProfile, now = Date.now()): PeriodSummary {
  const cycle = periodOf(profile, now)
  const isPersonal = personalFilter(accounts, businesses)
  const inPeriod = txs.filter((t) => t.date >= cycle.start && t.date <= now)
  const mine = inPeriod.filter(isPersonal)
  const biz = inPeriod.filter((t) => !isPersonal(t))
  const sum = (l: Tx[]) => l.reduce((s, t) => s + t.amount, 0)
  const income = mine.filter((t) => t.type !== 'expense')
  const expense = mine.filter((t) => t.type === 'expense')
  return {
    word: cycle.days <= 8 ? 'semana' : cycle.days <= 16 ? 'quincena' : 'mes',
    start: cycle.start,
    rangeLabel: cycle.hasPayday ? cycle.label : null,
    income: sum(income),
    incomeCount: income.length,
    expense: sum(expense),
    oneOffExpense: sum(expense.filter((t) => t.oneOff)),
    business: { income: sum(biz.filter((t) => t.type !== 'expense')), expense: sum(biz.filter((t) => t.type === 'expense')), count: biz.length },
  }
}
