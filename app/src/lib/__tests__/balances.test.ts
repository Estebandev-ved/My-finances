import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, type Tx } from '../db'
import { transferMoney } from '../money'
import { addLoan, closeLoan } from '../savings'
import { addTx, deleteTx, restoreTx, updateTx } from '../transactions'

/** Lo que vale cada cuenta (en COP), para comparar antes y después. */
const balances = async () => Object.fromEntries((await db.accounts.toArray()).map((a) => [a.id, a.balance * a.rateToCop]))
const total = async () => Object.values(await balances()).reduce((s, v) => s + v, 0)

let a = 0
let b = 0

describe('la plata de las cuentas siempre cuadra', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.accounts.clear()
    a = (await db.accounts.add({ name: 'Nu', kind: 'bank', currency: 'COP', balance: 1_000_000, rateToCop: 1 } as never)) as number
    b = (await db.accounts.add({ name: 'Efectivo', kind: 'cash', currency: 'COP', balance: 200_000, rateToCop: 1 } as never)) as number
  })

  it('un ingreso suma, un gasto resta, y borrarlos lo devuelve todo', async () => {
    const inc = await addTx({ type: 'income', amount: 750_000, category: 'Mesada', accountId: a, date: Date.now() })
    const exp = await addTx({ type: 'expense', amount: 120_000, category: 'Comida', accountId: a, date: Date.now() })
    expect((await balances())[a]).toBe(1_630_000)
    await deleteTx((await db.transactions.get(exp))!)
    await deleteTx((await db.transactions.get(inc))!)
    expect((await balances())[a]).toBe(1_000_000)
  })

  it('restaurar un movimiento borrado deja el saldo como estaba antes de borrarlo', async () => {
    const id = await addTx({ type: 'expense', amount: 80_000, category: 'Ocio', accountId: a, date: Date.now() })
    const tx = (await db.transactions.get(id))!
    await deleteTx(tx)
    expect((await balances())[a]).toBe(1_000_000)
    await restoreTx(tx)
    expect((await balances())[a]).toBe(920_000)
  })

  it('cambiar un movimiento de cuenta o de monto corrige las dos cuentas', async () => {
    const id = await addTx({ type: 'expense', amount: 50_000, category: 'Comida', accountId: a, date: Date.now() })
    const tx = (await db.transactions.get(id))!
    await updateTx(tx, { type: 'expense', amount: 70_000, category: 'Comida', accountId: b, date: tx.date })
    const now = await balances()
    expect(now[a]).toBe(1_000_000)
    expect(now[b]).toBe(130_000)
  })

  it('una transferencia no cambia el total ni cuenta como ingreso o gasto', async () => {
    await transferMoney(a, b, 300_000)
    const now = await balances()
    expect(now[a]).toBe(700_000)
    expect(now[b]).toBe(500_000)
    expect(await db.transactions.count()).toBe(0)
  })

  it('no deja transferir más de lo que hay ni a la misma cuenta, y no cambia nada si falla', async () => {
    await expect(transferMoney(a, b, 5_000_000)).rejects.toThrow()
    await expect(transferMoney(a, a, 100)).rejects.toThrow()
    await expect(transferMoney(a, b, 0)).rejects.toThrow()
    expect(await balances()).toEqual({ [a]: 1_000_000, [b]: 200_000 })
  })

  it('prestar baja la cuenta y recuperar el préstamo devuelve el capital sin contarlo como ingreso', async () => {
    await addLoan({ person: 'Ana', concept: 'Préstamo', amount: 100_000, monthlyRate: 0 }, a)
    expect((await balances())[a]).toBe(900_000)
    const loan = (await db.loans.toArray())[0]
    await closeLoan(loan, a)
    expect((await balances())[a]).toBe(1_000_000)
    expect(await db.transactions.count()).toBe(0)
  })

  it('después de muchos movimientos mezclados, el total es exactamente lo esperado', async () => {
    // Secuencia fija (sin azar) de ingresos, gastos, ediciones, borrados y traslados
    const start = await total()
    let expected = start
    const ids: number[] = []
    for (let i = 1; i <= 24; i++) {
      const acc = i % 2 ? a : b
      const amount = i * 7_000
      const type: Tx['type'] = i % 3 === 0 ? 'income' : 'expense'
      ids.push(await addTx({ type, amount, category: 'Otro', accountId: acc, date: Date.now() + i }))
      expected += type === 'income' ? amount : -amount
      if (i % 5 === 0) {
        await transferMoney(a, b, 10_000) // no cambia el total
      }
      if (i % 4 === 0) {
        const tx = (await db.transactions.get(ids[ids.length - 2]))!
        const next = tx.amount + 3_000
        await updateTx(tx, { ...tx, amount: next })
        expected += tx.type === 'income' ? 3_000 : -3_000
      }
      if (i % 6 === 0) {
        const tx = (await db.transactions.get(ids[0]))!
        if (tx) {
          await deleteTx(tx)
          ids.shift()
          expected += tx.type === 'income' ? -tx.amount : tx.amount
        }
      }
    }
    expect(await total()).toBe(expected)
  })
})
