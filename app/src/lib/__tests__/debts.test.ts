import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { debtProgress, payDebt } from '../debtPay'
import { addTx, deleteTx, updateTx } from '../transactions'

const cash = () => db.accounts.toCollection().first()
const newCard = (owed = 0) => db.debts.add({ name: 'Visa', kind: 'card', owed, limit: 1_000_000, createdAt: 1 })

describe('tarjeta de crédito', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.accounts.update((await cash())!.id, { balance: 100_000 })
  })

  it('un gasto con tarjeta suma a la deuda y no baja ninguna cuenta', async () => {
    const cardId = await newCard(200_000)
    await addTx({ type: 'expense', amount: 50_000, category: 'Comida', accountId: 0, cardId, date: Date.now() })
    expect((await db.debts.get(cardId))!.owed).toBe(250_000)
    expect((await cash())!.balance).toBe(100_000)
  })

  it('borrar o cambiar el gasto con tarjeta corrige la deuda', async () => {
    const cardId = await newCard(0)
    const id = await addTx({ type: 'expense', amount: 40_000, category: 'Comida', accountId: 0, cardId, date: Date.now() })
    const tx = (await db.transactions.get(id))!
    await updateTx(tx, { type: 'expense', amount: 10_000, category: 'Comida', accountId: 0, cardId, date: tx.date })
    expect((await db.debts.get(cardId))!.owed).toBe(10_000)
    await deleteTx((await db.transactions.get(id))!)
    expect((await db.debts.get(cardId))!.owed).toBe(0)
  })
})

describe('pagar una deuda', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.accounts.update((await cash())!.id, { balance: 100_000 })
  })

  it('baja la cuenta y la deuda, suma lo pagado y deja rastro sin crear gasto', async () => {
    const acc = (await cash())!
    const id = await db.debts.add({ name: 'Crédito celular', kind: 'loan', owed: 90_000, installment: 30_000, installmentsLeft: 3, createdAt: 1 })
    const paid = await payDebt(id, 30_000, acc.id)
    expect(paid).toBe(30_000)
    const debt = (await db.debts.get(id))!
    expect(debt).toMatchObject({ owed: 60_000, paid: 30_000, installmentsLeft: 2 })
    expect((await cash())!.balance).toBe(70_000)
    expect((await db.trail.toArray())[0]).toMatchObject({ kind: 'debt-payment', person: 'Crédito celular', amount: 30_000 })
    expect(await db.transactions.count()).toBe(0)
  })

  it('nunca paga más de lo que se debe y saldar deja las cuotas en cero', async () => {
    const acc = (await cash())!
    const id = await db.debts.add({ name: 'Visa', kind: 'card', owed: 20_000, installmentsLeft: 5, createdAt: 1 })
    expect(await payDebt(id, 50_000, acc.id)).toBe(20_000)
    expect(await db.debts.get(id)).toMatchObject({ owed: 0, paid: 20_000, installmentsLeft: 0 })
    await expect(payDebt(id, 5_000, acc.id)).rejects.toThrow()
  })

  it('el avance del cerdito es lo pagado sobre el total', () => {
    expect(debtProgress([{ owed: 750, paid: 250 }, { owed: 0, paid: 0 }]).ratio).toBe(0.25)
    expect(debtProgress([]).ratio).toBe(0)
  })
})
