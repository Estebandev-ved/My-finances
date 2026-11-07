import { db, type Debt } from './db'
import { formatCop } from './format'

const round6 = (n: number) => Math.round(n * 1e6) / 1e6

/** Cuánto llevas pagado del total que has tenido que pagar (lo que debes hoy + lo ya pagado). 0 a 1. */
export function debtProgress(debts: Pick<Debt, 'owed' | 'paid'>[]): { paid: number; owed: number; ratio: number } {
  const paid = debts.reduce((s, d) => s + (d.paid ?? 0), 0)
  const owed = debts.reduce((s, d) => s + d.owed, 0)
  const total = paid + owed
  return { paid, owed, ratio: total > 0 ? paid / total : 0 }
}

/**
 * Paga (o abona) una deuda desde una cuenta: baja la cuenta, baja lo que debes, suma a lo pagado y descuenta la cuota
 * que faltaba si el pago la cubre. No es un gasto nuevo (el gasto ya se anotó al comprar o recibir el préstamo):
 * deja un rastro en Movimientos. Devuelve lo que se pagó de verdad (nunca más de lo que se debe).
 */
export async function payDebt(debtId: number, amount: number, accountId: number, now = Date.now()): Promise<number> {
  return db.transaction('rw', [db.debts, db.accounts, db.trail], async () => {
    const debt = await db.debts.get(debtId)
    const account = await db.accounts.get(accountId)
    if (!debt || !account) throw new Error('No se encontró la deuda o la cuenta')
    const pay = Math.min(Math.round(amount), debt.owed)
    if (!(pay > 0)) throw new Error('El pago debe ser mayor a cero')
    const owed = debt.owed - pay
    let left = debt.installmentsLeft
    if (left && left > 0) {
      const covered = debt.installment ? Math.max(0, Math.floor((pay + 1) / debt.installment)) : 0
      left = owed <= 0 ? 0 : Math.max(0, left - covered)
    }
    await db.accounts.update(account.id, { balance: round6(account.balance - pay / account.rateToCop) })
    await db.debts.update(debt.id, { owed, paid: (debt.paid ?? 0) + pay, ...(left !== undefined ? { installmentsLeft: left } : {}) })
    await db.trail.add({ date: now, kind: 'debt-payment', person: debt.name, amount: pay, accountId, note: owed <= 0 ? '¡Deuda saldada!' : `Te quedan ${formatCop(owed)}` })
    return pay
  })
}
