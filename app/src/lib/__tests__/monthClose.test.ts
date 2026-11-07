import { describe, expect, it } from 'vitest'
import { monthClose, monthKey, monthName, prevMonthKey } from '../monthClose'

const at = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d, 17)
const tx = (type: 'income' | 'expense' | 'sale', amount: number, date: number, category = 'Comida') => ({ type, amount, date, category })

describe('monthClose', () => {
  it('claves de mes en hora de Colombia', () => {
    expect(monthKey(Date.UTC(2026, 10, 1, 3))).toBe('2026-10') // 10 p. m. del 31 en Bogotá
    expect(prevMonthKey('2026-01')).toBe('2025-12')
    expect(monthName('2026-10')).toBe('octubre')
  })

  const oct = [tx('income', 900_000, at(2026, 10, 2)), tx('expense', 300_000, at(2026, 10, 5)), tx('expense', 100_000, at(2026, 10, 9), 'Ocio'), tx('expense', 50_000, at(2026, 10, 12)), tx('expense', 20_000, at(2026, 10, 20))]
  const sep = [tx('expense', 400_000, at(2026, 9, 10))]

  it('solo cierra en los primeros 7 días del mes', () => {
    expect(monthClose([...oct, ...sep], at(2026, 11, 3))).not.toBeNull()
    expect(monthClose([...oct, ...sep], at(2026, 11, 20))).toBeNull()
  })

  it('calcula lo que sobró, la categoría más gastada y el cambio', () => {
    const c = monthClose([...oct, ...sep], at(2026, 11, 3))!
    expect(c.last.key).toBe('2026-10')
    expect(c.net).toBe(430_000)
    expect(c.last.topCategory).toBe('Comida')
    expect(c.last.topAmount).toBe(370_000)
    expect(c.expenseChange).toBe(18) // 470.000 frente a 400.000
  })

  it('con pocos movimientos no hay cierre', () => {
    expect(monthClose(oct.slice(0, 3), at(2026, 11, 3))).toBeNull()
  })
})
