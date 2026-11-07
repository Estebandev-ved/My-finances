import { describe, expect, it } from 'vitest'
import type { Goal, Tx } from '../db'
import { computeProfile } from '../profile'

const DAY = 86_400_000
const NOW = new Date(2026, 9, 15, 12).getTime() // 15 oct 2026

let id = 0
const tx = (type: Tx['type'], amount: number, daysAgo: number, category = 'Comida'): Tx => ({ id: ++id, type, amount, category, accountId: 1, date: NOW - daysAgo * DAY })
const goal = (target: number, saved: number): Goal => ({ id: ++id, name: 'g', target, saved, createdAt: NOW })

describe('computeProfile', () => {
  it('sin datos todo queda en cero o vacío', () => {
    const p = computeProfile([], [], NOW)
    expect(p.movements).toBe(0)
    expect(p.since).toBeNull()
    expect(p.monthRate).toBeNull()
    expect(p.topCategories).toEqual([])
    expect(p.biggestExpense).toBeNull()
    expect(p.goals.pct).toBeNull()
  })

  it('suma ingresos (incluye ventas) y gastos del mes y calcula el ahorro', () => {
    const p = computeProfile([tx('income', 1_000_000, 2), tx('sale', 200_000, 1), tx('expense', 300_000, 0)], [], NOW)
    expect(p.monthIncome).toBe(1_200_000)
    expect(p.monthExpense).toBe(300_000)
    expect(p.monthRate).toBe(75)
    expect(p.totalIncome).toBe(1_200_000)
  })

  it('ignora movimientos con fecha futura', () => {
    const p = computeProfile([tx('expense', 50_000, 1), tx('expense', 90_000, -3)], [], NOW)
    expect(p.movements).toBe(1)
    expect(p.totalExpense).toBe(50_000)
  })

  it('ordena las categorías por monto en los últimos 30 días', () => {
    const p = computeProfile([tx('expense', 100_000, 3, 'Comida'), tx('expense', 300_000, 5, 'Transporte'), tx('expense', 50_000, 40, 'Ocio')], [], NOW)
    expect(p.topCategories.map((c) => c.category)).toEqual(['Transporte', 'Comida'])
    expect(p.topCategories[0].pct).toBe(75)
    expect(p.biggestExpense?.category).toBe('Transporte')
  })

  it('el día más caro solo aparece con 10 gastos o más', () => {
    const few = Array.from({ length: 9 }, (_, i) => tx('expense', 1000, i))
    expect(computeProfile(few, [], NOW).priciestWeekday).toBeNull()
    const many = Array.from({ length: 10 }, (_, i) => tx('expense', 1000, i))
    expect(computeProfile(many, [], NOW).priciestWeekday).not.toBeNull()
  })

  it('metas: cumplidas, porcentaje y total apartado', () => {
    const p = computeProfile([], [goal(100, 100), goal(100, 50), goal(200, 500)], NOW)
    expect(p.goals.total).toBe(3)
    expect(p.goals.done).toBe(2)
    expect(p.goals.saved).toBe(650)
    expect(p.goals.pct).toBe(88) // (100 + 50 + 200 tope) / 400
  })

  it('días desde el primer movimiento cuenta el día de hoy', () => {
    expect(computeProfile([tx('expense', 1, 0)], [], NOW).daysSince).toBe(1)
    expect(computeProfile([tx('expense', 1, 9)], [], NOW).daysSince).toBe(10)
  })
})
