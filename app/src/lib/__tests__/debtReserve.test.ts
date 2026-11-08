import { describe, expect, it } from 'vitest'
import type { Debt } from '../db'
import { debtReserve, freeAfterDebts, perDayAfterDebts } from '../debtReserve'

const at = (m: number, d: number) => new Date(2026, m, d, 12).getTime()
const quincena = { start: new Date(2026, 10, 1).getTime(), end: new Date(2026, 10, 16).getTime() } // 1 a 15 de noviembre
const mes = { start: new Date(2026, 10, 1).getTime(), end: new Date(2026, 11, 1).getTime() }

let n = 0
const debt = (over: Partial<Debt>): Debt => ({ id: ++n, name: 'Nu', kind: 'card', owed: 1_000_000, installment: 200_000, dueDay: 10, createdAt: 1, ...over })
const pay = (person: string, amount: number, date: number) => ({ kind: 'debt-payment' as const, person, amount, date })

describe('cuánto apartar para deudas', () => {
  it('cuenta la cuota si su día de pago cae en el periodo, y no si cae fuera', () => {
    const debts = [debt({ name: 'Nu', dueDay: 10, installment: 200_000 }), debt({ name: 'Moto', dueDay: 25, installment: 350_000 })]
    const q = debtReserve(debts, [], quincena)
    expect(q.items.map((i) => i.name)).toEqual(['Nu'])
    expect(q.total).toBe(200_000)
    expect(debtReserve(debts, [], mes).total).toBe(550_000)
  })

  it('ordena por fecha y calcula lo pendiente al restar lo ya pagado', () => {
    const debts = [debt({ name: 'Moto', dueDay: 12, installment: 300_000 }), debt({ name: 'Nu', dueDay: 5, installment: 200_000 })]
    const r = debtReserve(debts, [pay('Nu', 200_000, at(10, 5)), pay('Moto', 100_000, at(10, 8))], quincena)
    expect(r.items.map((i) => i.name)).toEqual(['Nu', 'Moto'])
    expect(r.items[0]).toMatchObject({ paid: 200_000, left: 0 })
    expect(r.items[1]).toMatchObject({ paid: 100_000, left: 200_000 })
    expect(r.total).toBe(500_000)
    expect(r.pending).toBe(200_000)
  })

  it('un pago de otro periodo o de otra deuda no cuenta', () => {
    const r = debtReserve([debt({ name: 'Nu' })], [pay('Nu', 200_000, at(9, 20)), pay('Otra', 200_000, at(10, 3))], quincena)
    expect(r.pending).toBe(200_000)
  })

  it('sin día de pago estima la parte proporcional de la cuota mensual', () => {
    const r = debtReserve([debt({ dueDay: undefined, installment: 300_000 })], [], quincena)
    expect(r.items[0].estimated).toBe(true)
    expect(r.total).toBe(150_000) // 15 de 30 días
    expect(debtReserve([debt({ dueDay: undefined, installment: 300_000 })], [], mes).total).toBe(300_000)
  })

  it('la cuota no pasa de lo que se debe, y las deudas sin cuota o saldadas no cuentan', () => {
    const r = debtReserve([debt({ owed: 80_000, installment: 200_000 }), debt({ installment: undefined }), debt({ owed: 0 }), debt({ installmentsLeft: 0 })], [], mes)
    expect(r.total).toBe(80_000)
    expect(r.items).toHaveLength(1)
  })

  it('un día de pago 31 cae el último día de los meses cortos', () => {
    const nov = debtReserve([debt({ dueDay: 31 })], [], mes) // noviembre tiene 30
    expect(nov.items[0].dueAt).toBe(at(10, 30))
  })

  it('un periodo que cruza de un mes a otro (del 16 al 15) encuentra el día de pago en cualquiera', () => {
    const p = { start: new Date(2026, 9, 16).getTime(), end: new Date(2026, 10, 16).getTime() }
    expect(debtReserve([debt({ dueDay: 20 })], [], p).items[0].dueAt).toBe(at(9, 20))
    expect(debtReserve([debt({ dueDay: 5 })], [], p).items[0].dueAt).toBe(at(10, 5))
    expect(debtReserve([debt({ dueDay: 16 })], [], p).items).toHaveLength(1)
  })

  it('lo libre después de deudas puede ser negativo, y el "por día" no baja de cero', () => {
    const r = { pending: 300_000 }
    expect(freeAfterDebts(1_000_000, r)).toBe(700_000)
    expect(freeAfterDebts(100_000, r)).toBe(-200_000)
    expect(perDayAfterDebts(50_000, 10, r)).toBe(20_000)
    expect(perDayAfterDebts(10_000, 10, r)).toBe(0)
    expect(perDayAfterDebts(50_000, 0, r)).toBe(0)
  })
})
