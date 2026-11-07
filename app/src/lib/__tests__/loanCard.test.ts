import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { addLoan } from '../savings'

const loan = { person: 'Novia', concept: 'Compras', amount: 200_000, monthlyRate: 0 }

describe('préstamo con tarjeta de crédito', () => {
  beforeEach(async () => {
    await Promise.all([db.loans.clear(), db.accounts.clear(), db.debts.clear(), db.trail.clear(), db.transactions.clear()])
  })

  it('sube lo que debes en la tarjeta, no toca cuentas ni crea gasto', async () => {
    const acc = await db.accounts.add({ name: 'Nu', kind: 'bank', currency: 'COP', balance: 1_000_000, rateToCop: 1 } as never)
    const card = await db.debts.add({ name: 'Nu', kind: 'card', owed: 300_000 } as never)
    await addLoan(loan, null, card as number)
    expect((await db.debts.get(card as number))?.owed).toBe(500_000)
    expect((await db.accounts.get(acc as number))?.balance).toBe(1_000_000)
    expect(await db.loans.count()).toBe(1)
    expect(await db.transactions.count()).toBe(0)
    expect((await db.trail.toArray())[0].note).toContain('tarjeta Nu')
  })

  it('con una cuenta sigue bajando el saldo y no toca deudas', async () => {
    const acc = await db.accounts.add({ name: 'Efectivo', kind: 'cash', currency: 'COP', balance: 500_000, rateToCop: 1 } as never)
    const card = await db.debts.add({ name: 'Nu', kind: 'card', owed: 300_000 } as never)
    await addLoan(loan, acc as number)
    expect((await db.accounts.get(acc as number))?.balance).toBe(300_000)
    expect((await db.debts.get(card as number))?.owed).toBe(300_000)
  })

  it('si la tarjeta no existe, no guarda nada', async () => {
    await expect(addLoan(loan, null, 999)).rejects.toThrow()
    expect(await db.loans.count()).toBe(0)
  })
})
