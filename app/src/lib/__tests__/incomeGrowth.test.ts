import { describe, expect, it } from 'vitest'
import { analyzeIncome, humanSpan, monthlyIncomeSeries, projectSum } from '../incomeGrowth'

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime()
const inc = (amount: number, date: number) => ({ type: 'income' as const, amount, date })
const NOW = at(2026, 11, 15)

describe('ingresos por mes', () => {
  it('rellena con 0 los meses vacíos y no cuenta gastos', () => {
    const s = monthlyIncomeSeries([inc(100, at(2026, 8, 5)), { type: 'expense', amount: 50, date: at(2026, 9, 5) }, inc(200, at(2026, 11, 1))], NOW)
    expect(s.map((x) => x.total)).toEqual([100, 0, 0, 200])
  })
  it('sin ingresos no hay análisis', () => {
    expect(analyzeIncome([], NOW)).toBeNull()
  })
})

describe('proyección', () => {
  it('plano: 36 veces el mes', () => {
    expect(projectSum(1_000_000, 0)).toBe(36_000_000)
  })
  it('con crecimiento suma más', () => {
    expect(projectSum(1_000_000, 0.02)).toBeGreaterThan(36_000_000)
  })
})

describe('análisis', () => {
  it('detecta que subió y proyecta con el ritmo, con tope', () => {
    const txs = [inc(1_000_000, at(2026, 5, 3)), inc(1_000_000, at(2026, 6, 3)), inc(1_000_000, at(2026, 7, 3)), inc(2_000_000, at(2026, 8, 3)), inc(2_000_000, at(2026, 9, 3)), inc(2_000_000, at(2026, 10, 3))]
    const a = analyzeIncome(txs, NOW)!
    expect(a.before).toBe(1_000_000)
    expect(a.now).toBe(2_000_000)
    expect(a.change).toBeCloseTo(1)
    expect(a.monthlyGrowth).toBeLessThanOrEqual(0.03)
    expect(a.monthlyGrowth).toBeGreaterThan(0)
    expect(a.flat3y).toBe(72_000_000)
    expect(a.growing3y).toBeGreaterThan(a.flat3y)
    expect(a.lowData).toBe(false)
  })

  it('un ingreso que se mantiene no inventa crecimiento ni hito', () => {
    const txs = [1, 2, 3, 4].map((i) => inc(1_500_000, at(2026, 6 + i, 3)))
    const a = analyzeIncome(txs, NOW)!
    expect(a.monthlyGrowth).toBe(0)
    expect(a.milestone).toBeNull()
    expect(a.growing3y).toBe(a.flat3y)
  })

  it('si el ingreso se multiplica, dice cuánto tiempo te tomaba antes ganar lo de esta semana', () => {
    const txs = [inc(1_000_000, at(2026, 5, 3)), inc(1_000_000, at(2026, 6, 3)), inc(1_000_000, at(2026, 7, 3)), inc(5_000_000, at(2026, 8, 3)), inc(5_000_000, at(2026, 9, 3)), inc(5_000_000, at(2026, 10, 3)), inc(8_000_000, at(2026, 11, 12))]
    const m = analyzeIncome(txs, NOW)!.milestone!
    expect(m.window).toBe('day')
    expect(m.oldMonths).toBe(8)
  })

  it('con un solo mes avisa que son pocos datos', () => {
    const a = analyzeIncome([inc(900_000, at(2026, 11, 2))], NOW)!
    expect(a.lowData).toBe(true)
    expect(a.milestone).toBeNull()
    expect(a.typical).toBe(900_000)
  })
})

describe('tiempo legible', () => {
  it('días, meses y años', () => {
    expect(humanSpan(0.1)).toBe('3 días')
    expect(humanSpan(1)).toBe('1 mes')
    expect(humanSpan(8)).toBe('8 meses')
    expect(humanSpan(36)).toBe('3 años')
    expect(humanSpan(30)).toBe('2,5 años')
  })
})
