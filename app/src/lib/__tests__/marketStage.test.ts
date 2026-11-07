import { describe, expect, it } from 'vitest'
import { marketStage } from '../market'

const base = { free: 500_000, flexible: false }

describe('marketStage', () => {
  it('sin gastos medidos o sin colchón: primero el colchón', () => {
    expect(marketStage({ ...base, emergency: 0, monthlyExpense: 0 }).stage).toBe('cushion')
    expect(marketStage({ ...base, emergency: 100_000, monthlyExpense: 800_000 }).stage).toBe('cushion')
  })

  it('con 1 a 3 meses de colchón: construyendo, y dice cuánto falta', () => {
    const s = marketStage({ ...base, emergency: 1_000_000, monthlyExpense: 500_000 })
    expect(s.stage).toBe('building')
    expect(s.missing).toBe(500_000)
    expect(s.canExplore).toBe(0)
  })

  it('con colchón completo: listo, y propone el 10 % de lo libre', () => {
    const s = marketStage({ ...base, emergency: 1_500_000, monthlyExpense: 500_000 })
    expect(s.stage).toBe('ready')
    expect(s.canExplore).toBe(50_000)
  })

  it('con ingreso variable pide 6 meses', () => {
    const s = marketStage({ ...base, flexible: true, emergency: 1_500_000, monthlyExpense: 500_000 })
    expect(s.stage).toBe('building')
    expect(s.target).toBe(6)
  })
})
