import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { addDaySale, defaultSaleAccount, profitNote, saleDate, salesReminders } from '../businessDay'
import { db } from '../db'

const NOW = new Date(2026, 10, 7, 18, 30).getTime()
const DAY = 86_400_000

describe('qué decir cuando la ganancia sale negativa', () => {
  it('sin ventas anotadas no asusta: avisa que faltan las ventas', () => {
    expect(profitNote(0, 300_000)).toEqual({ kind: 'no-sales', costs: 300_000 })
  })
  it('con ventas que aún no cubren los insumos, dice cuánto falta', () => {
    expect(profitNote(100_000, 300_000)).toEqual({ kind: 'recovering', missing: 200_000 })
  })
  it('si las ventas cubren los costos, o no hay costos, no dice nada', () => {
    expect(profitNote(300_000, 300_000)).toBeNull()
    expect(profitNote(500_000, 300_000)).toBeNull()
    expect(profitNote(0, 0)).toBeNull()
  })
})

describe('recordatorio de ventas del día', () => {
  const biz = [{ id: 'granizados', name: 'Granizados', icon: 'cup' }]
  const evening = new Date(2026, 10, 7, 19).getTime()
  const tx = (type: 'sale' | 'expense', category: string, date: number, id = 1) => ({ id, type, amount: 50_000, category, accountId: 1, date })

  it('avisa en la tarde si el negocio está activo y hoy no hay ventas', () => {
    const r = salesReminders(biz, [tx('sale', 'Granizados', evening - 2 * DAY)], evening)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ id: 'sales-granizados', kind: 'sales', level: 'info', to: '/negocios' })
    expect(r[0].title).toContain('Granizados')
  })

  it('también avisa si solo hay costos recientes (compró insumos y no ha vendido)', () => {
    expect(salesReminders(biz, [tx('expense', 'Insumos granizados', evening - DAY)], evening)).toHaveLength(1)
  })

  it('no avisa antes de las 6 p. m., si ya vendió hoy, ni si el negocio lleva días quieto', () => {
    const morning = new Date(2026, 10, 7, 10).getTime()
    expect(salesReminders(biz, [tx('sale', 'Granizados', morning - DAY)], morning)).toEqual([])
    expect(salesReminders(biz, [tx('sale', 'Granizados', new Date(2026, 10, 7, 14).getTime())], evening)).toEqual([])
    expect(salesReminders(biz, [tx('sale', 'Granizados', evening - 10 * DAY)], evening)).toEqual([])
    expect(salesReminders(biz, [], evening)).toEqual([])
  })
})

describe('venta del día', () => {
  it('hoy conserva la hora; ayer y antier caen al mediodía', () => {
    expect(saleDate('today', NOW)).toBe(NOW)
    expect(saleDate('yesterday', NOW)).toBe(new Date(2026, 10, 6, 12).getTime())
    expect(saleDate('before', NOW)).toBe(new Date(2026, 10, 5, 12).getTime())
    expect(saleDate('yesterday', NOW)).toBeLessThan(NOW - DAY / 2 + 1)
  })

  it('propone la cuenta del negocio, si no el efectivo, si no la primera', () => {
    expect(defaultSaleAccount([{ kind: 'bank', owner: undefined }, { kind: 'cash', owner: undefined }, { kind: 'wallet', owner: 'business' }])).toMatchObject({ owner: 'business' })
    expect(defaultSaleAccount([{ kind: 'bank', owner: undefined }, { kind: 'cash', owner: undefined }])).toMatchObject({ kind: 'cash' })
    expect(defaultSaleAccount([{ kind: 'bank', owner: undefined }])).toMatchObject({ kind: 'bank' })
    expect(defaultSaleAccount([])).toBeUndefined()
  })

  describe('al guardar', () => {
    beforeEach(async () => {
      await db.delete()
      await db.open()
    })

    it('es un solo movimiento de venta que suma a la cuenta', async () => {
      const acc = (await db.accounts.toCollection().first())!
      await db.accounts.update(acc.id, { balance: 10_000 })
      await addDaySale('Granizados', 85_000, acc.id, 'yesterday', NOW)
      const sales = await db.transactions.where('type').equals('sale').toArray()
      expect(sales).toHaveLength(1)
      expect(sales[0]).toMatchObject({ category: 'Granizados', amount: 85_000, accountId: acc.id, note: 'Ventas del día', date: new Date(2026, 10, 6, 12).getTime() })
      expect((await db.accounts.get(acc.id))!.balance).toBe(95_000)
    })
  })
})
