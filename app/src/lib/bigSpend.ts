import { db, type Tx } from './db'
import { periodOf, readIncome, type IncomeProfile } from './income'

/** Desde cuánto un gasto se considera "grande": 20 % de lo que entra (mínimo 100 mil); sin saber lo que entra, 300 mil. */
export const bigSpendCut = (expectedIncome: number) => (expectedIncome > 0 ? Math.max(100_000, Math.round(expectedIncome * 0.2)) : 300_000)

export interface BigSpendInfo {
  big: boolean
  /** Lo que se puede gastar por día para cerrar el ciclo con lo que entra (null = no se sabe cuánto entra; 0 = ya se pasó) */
  perDay: number | null
  daysLeft: number
}

/**
 * Mira el ciclo de la persona después de anotar un gasto: ¿fue grande? y, si lo fue, cuánto le queda por día
 * (sin culpa: un número alcanzable en vez del rojo).
 */
export function bigSpendInfo(amount: number, txs: Tx[], profile: IncomeProfile, now = Date.now()): BigSpendInfo {
  const cycle = periodOf(profile, now)
  const inCycle = txs.filter((t) => t.date >= cycle.start && t.type !== 'sale')
  const income = inCycle.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = inCycle.filter((t) => t.type === 'expense' && !t.oneOff).reduce((s, t) => s + t.amount, 0)
  const expected = Math.max(income, profile.typical ?? 0)
  const perDay = expected > 0 && cycle.daysLeft > 0 ? Math.max(0, Math.round((expected - expense) / cycle.daysLeft)) : null
  return { big: amount >= bigSpendCut(expected), perDay, daysLeft: cycle.daysLeft }
}

/** Igual que `bigSpendInfo`, leyendo los movimientos y el perfil de ingreso del teléfono. */
export async function readBigSpendInfo(amount: number, now = Date.now()) {
  return bigSpendInfo(amount, await db.transactions.where('date').aboveOrEqual(now - 62 * 86_400_000).toArray(), readIncome(), now)
}
