import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { addCredit, collectCredit, creditLeft, removeCredit, restoreCredit } from '../business'
import { db } from '../db'
import { addLoan, closeLoan, payLoan, removeLoan, restoreLoan } from '../savings'
import { addTx, deleteTx, restoreTx } from '../transactions'

const cash = () => db.accounts.toCollection().first()

describe('rastro de préstamos y fiados', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    const acc = await cash()
    await db.accounts.update(acc!.id, { balance: 100_000 })
  })

  it('un préstamo deja rastro, baja el saldo y no crea gasto', async () => {
    const acc = (await cash())!
    await addLoan({ person: 'Juan', concept: 'Almuerzo', amount: 30_000, monthlyRate: 0 }, acc.id)
    const rows = await db.trail.toArray()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ kind: 'loan-out', person: 'Juan', amount: 30_000, accountId: acc.id })
    expect((await cash())!.balance).toBe(70_000)
    expect(await db.transactions.count()).toBe(0)
  })

  it('al cerrar el préstamo vuelve la plata y queda el rastro de la devolución', async () => {
    const acc = (await cash())!
    await addLoan({ person: 'Juan', concept: 'Almuerzo', amount: 30_000, monthlyRate: 0 }, acc.id)
    const loan = (await db.loans.toCollection().first())!
    await closeLoan(loan, acc.id)
    expect((await cash())!.balance).toBe(100_000)
    expect((await db.trail.toArray()).map((r) => r.kind)).toEqual(['loan-out', 'loan-back'])
    expect(await db.loans.count()).toBe(0)
  })

  it('borrar un préstamo deja constancia', async () => {
    await addLoan({ person: 'Ana', concept: 'Préstamo', amount: 10_000, monthlyRate: 0 }, null)
    const loan = (await db.loans.toCollection().first())!
    await removeLoan(loan)
    expect((await db.trail.toArray()).map((r) => r.kind)).toEqual(['loan-out', 'loan-removed'])
  })

  it('un fiado nuevo y su borrado dejan rastro sin tocar cuentas', async () => {
    await addCredit({ business: 'granizados', person: 'Luis', amount: 12_000 })
    const credit = (await db.credits.toCollection().first())!
    await removeCredit(credit)
    expect((await db.trail.toArray()).map((r) => r.kind)).toEqual(['credit-new', 'credit-removed'])
    expect((await cash())!.balance).toBe(100_000)
  })
})

describe('abonos, ajustes y deshacer', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    const acc = (await cash())!
    await db.accounts.update(acc.id, { balance: 100_000 })
  })

  it('un abono de fiado baja lo que falta y el último lo salda', async () => {
    const acc = (await cash())!
    await addCredit({ business: 'granizados', person: 'Luis', amount: 20_000 })
    let credit = (await db.credits.toCollection().first())!
    await collectCredit(credit, acc.id, 5_000)
    credit = (await db.credits.get(credit.id))!
    expect(creditLeft(credit)).toBe(15_000)
    expect(credit.paidAt).toBeUndefined()
    expect((await cash())!.balance).toBe(105_000)
    await collectCredit(credit, acc.id)
    credit = (await db.credits.get(credit.id))!
    expect(creditLeft(credit)).toBe(0)
    expect(credit.paidAt).toBeDefined()
    expect((await cash())!.balance).toBe(120_000)
    expect(await db.transactions.count()).toBe(2)
  })

  it('un abono no puede pasar de lo que falta', async () => {
    const acc = (await cash())!
    await addCredit({ business: 'granizados', person: 'Luis', amount: 10_000 })
    const credit = (await db.credits.toCollection().first())!
    await collectCredit(credit, acc.id, 99_000)
    expect((await cash())!.balance).toBe(110_000)
  })

  it('un abono a un préstamo devuelve capital sin contarlo como ingreso', async () => {
    const acc = (await cash())!
    await addLoan({ person: 'Juan', concept: 'Préstamo', amount: 50_000, monthlyRate: 0 }, acc.id)
    const loan = (await db.loans.toCollection().first())!
    await payLoan(loan, 20_000, acc.id)
    expect((await db.loans.get(loan.id))!.amount).toBe(30_000)
    expect((await cash())!.balance).toBe(70_000)
    expect(await db.transactions.count()).toBe(0)
    expect((await db.trail.toArray()).map((r) => r.kind)).toEqual(['loan-out', 'loan-payment'])
  })

  it('deshacer devuelve movimiento, fiado y préstamo', async () => {
    const acc = (await cash())!
    const id = await addTx({ type: 'expense', amount: 8_000, category: 'Comida', accountId: acc.id, date: Date.now() })
    const tx = (await db.transactions.get(id))!
    await deleteTx(tx)
    expect((await cash())!.balance).toBe(100_000)
    await restoreTx(tx)
    expect((await cash())!.balance).toBe(92_000)
    expect(await db.transactions.get(id)).toBeDefined()

    await addCredit({ business: 'granizados', person: 'Ana', amount: 5_000 })
    const credit = (await db.credits.toCollection().first())!
    const t1 = await removeCredit(credit)
    await restoreCredit(credit, t1)
    expect(await db.credits.count()).toBe(1)
    expect((await db.trail.toArray()).map((r) => r.kind)).toEqual(['credit-new'])

    await addLoan({ person: 'Beto', concept: 'Préstamo', amount: 1_000, monthlyRate: 0 }, null)
    const loan = (await db.loans.toCollection().first())!
    const t2 = await removeLoan(loan)
    await restoreLoan(loan, t2)
    expect(await db.loans.count()).toBe(1)
  })
})
