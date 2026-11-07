import { db, toCop, type Account, type Loan } from './db'
import { addTx } from './transactions'

const DAY = 86_400_000
const round6 = (n: number) => Math.round(n * 1e6) / 1e6

/** Interés simple de un préstamo desde el último cobro (mes = 30 días). */
export function accruedInterest(loan: Loan, now = Date.now()) {
  const from = loan.interestFrom ?? loan.startedAt ?? now
  const days = Math.max(0, (now - from) / DAY)
  return Math.round(loan.amount * loan.monthlyRate * (days / 30))
}

async function shiftBalance(accountId: number, deltaCop: number) {
  const acc = await db.accounts.get(accountId)
  if (acc) await db.accounts.update(accountId, { balance: round6(acc.balance + deltaCop / acc.rateToCop) })
}

/**
 * Presta plata. Si `fromAccountId` viene, ese dinero sale de la cuenta.
 * Si viene `cardId`, es plata prestada con tu tarjeta de crédito (alguien pagó con ella): sube lo que debes en la
 * tarjeta, no se toca ninguna cuenta y no cuenta como gasto tuyo.
 */
export function addLoan(loan: { person: string; concept: string; amount: number; monthlyRate: number }, fromAccountId: number | null, cardId?: number) {
  const now = Date.now()
  return db.transaction('rw', db.loans, db.accounts, db.trail, db.debts, async () => {
    const card = cardId !== undefined ? await db.debts.get(cardId) : undefined
    if (cardId !== undefined && !card) throw new Error('No encontré esa tarjeta.')
    await db.loans.add({ ...loan, nextDue: now + 30 * DAY, startedAt: now, interestFrom: now })
    if (card) await db.debts.update(card.id, { owed: card.owed + loan.amount })
    else if (fromAccountId !== null) await shiftBalance(fromAccountId, -loan.amount)
    await db.trail.add({ date: now, kind: 'loan-out', person: loan.person, amount: loan.amount, accountId: card ? undefined : (fromAccountId ?? undefined), note: card ? `${loan.concept} · con tarjeta ${card.name}` : loan.concept })
  })
}

/** Cobra el rendimiento acumulado: entra como ingreso "Rendimiento" y el interés vuelve a empezar. */
export function collectInterest(loan: Loan, accountId: number) {
  const now = Date.now()
  return db.transaction('rw', db.transactions, db.accounts, db.loans, async () => {
    const amount = accruedInterest(loan, now)
    if (amount > 0) {
      await addTx({ type: 'income', amount, category: 'Rendimiento', accountId, note: `Rendimiento: ${loan.person}`, date: now })
    }
    await db.loans.update(loan.id, { interestFrom: now, nextDue: now + 30 * DAY })
  })
}

/** Cierra el préstamo: cobra el rendimiento pendiente y devuelve el capital a la cuenta (el capital no es ingreso). */
export function closeLoan(loan: Loan, accountId: number) {
  const now = Date.now()
  return db.transaction('rw', db.transactions, db.accounts, db.loans, db.trail, async () => {
    const interest = accruedInterest(loan, now)
    if (interest > 0) {
      await addTx({ type: 'income', amount: interest, category: 'Rendimiento', accountId, note: `Rendimiento: ${loan.person}`, date: now })
    }
    await shiftBalance(accountId, loan.amount)
    await db.loans.delete(loan.id)
    await db.trail.add({ date: now, kind: 'loan-back', person: loan.person, amount: loan.amount, accountId, note: loan.concept })
  })
}

/**
 * Te abonan una parte del capital: vuelve a tu cuenta (no es ingreso), se cobra el rendimiento corrido hasta hoy
 * y el préstamo sigue con lo que falta. Si abonan todo, es lo mismo que cerrarlo.
 */
export function payLoan(loan: Loan, amount: number, accountId: number) {
  const pay = Math.round(amount)
  if (pay >= loan.amount) return closeLoan(loan, accountId)
  if (pay <= 0) return Promise.resolve()
  const now = Date.now()
  return db.transaction('rw', db.transactions, db.accounts, db.loans, db.trail, async () => {
    const interest = accruedInterest(loan, now)
    if (interest > 0) {
      await addTx({ type: 'income', amount: interest, category: 'Rendimiento', accountId, note: `Rendimiento: ${loan.person}`, date: now })
    }
    await shiftBalance(accountId, pay)
    await db.loans.update(loan.id, { amount: loan.amount - pay, interestFrom: now })
    await db.trail.add({ date: now, kind: 'loan-payment', person: loan.person, amount: pay, accountId, note: `Faltan ${(loan.amount - pay).toLocaleString('es-CO')}` })
  })
}

/** Borra el préstamo sin mover plata, pero deja constancia de que se borró. */
export function removeLoan(loan: Loan) {
  return db.transaction('rw', db.loans, db.trail, async () => {
    await db.loans.delete(loan.id)
    return db.trail.add({ date: Date.now(), kind: 'loan-removed', person: loan.person, amount: loan.amount, note: loan.concept })
  })
}

/** Deshace el borrado de un préstamo. */
export function restoreLoan(loan: Loan, trailId: number) {
  return db.transaction('rw', db.loans, db.trail, async () => {
    await db.loans.put(loan)
    await db.trail.delete(trailId)
  })
}

export interface ProjectionPoint {
  month: number
  total: number
  gain: number
}

/**
 * Proyección sin nuevos aportes: las cuentas con tasa rinden de forma compuesta
 * y los préstamos generan interés simple mensual. No incluye cambios del dólar.
 */
export function project(accounts: Account[], loans: Loan[], months: number): ProjectionPoint[] {
  const capital = accounts.reduce((s, a) => s + toCop(a), 0) + loans.reduce((s, l) => s + l.amount, 0)
  return Array.from({ length: months + 1 }, (_, m) => {
    const fromAccounts = accounts.reduce((s, a) => s + (a.yieldEA ? toCop(a) * (Math.pow(1 + a.yieldEA / 100, m / 12) - 1) : 0), 0)
    const fromLoans = loans.reduce((s, l) => s + l.amount * l.monthlyRate * m, 0)
    const gain = fromAccounts + fromLoans
    return { month: m, gain, total: capital + gain }
  })
}

/** Convierte lo que escribe la persona ("1.250,5" o "12.5") a número, o null si no sirve. */
export function parseNumber(input: string): number | null {
  const cleaned = input.trim().replace(/\s/g, '')
  if (!cleaned) return null
  const normalized = cleaned.includes(',') ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned
  const n = Number(normalized)
  return Number.isFinite(n) && n >= 0 ? n : null
}
