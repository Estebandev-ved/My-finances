import { describe, expect, it } from 'vitest'
import type { Tx } from '../db'
import { bigSpendCut, bigSpendInfo } from '../bigSpend'
import { DEFAULT_INCOME } from '../income'

const NOW = new Date(2026, 10, 10, 12).getTime()
const tx = (type: Tx['type'], amount: number, day: number, extra: Partial<Tx> = {}): Tx => ({ id: day * 1000 + amount, type, amount, category: 'Otro', accountId: 1, date: new Date(2026, 10, day, 12).getTime(), ...extra })

describe('gasto grande', () => {
  it('el corte es 20 % de lo que entra, con mínimo', () => {
    expect(bigSpendCut(2_000_000)).toBe(400_000)
    expect(bigSpendCut(300_000)).toBe(100_000)
    expect(bigSpendCut(0)).toBe(300_000)
  })

  it('detecta un gasto grande y da un número por día', () => {
    const txs = [tx('income', 1_000_000, 1), tx('expense', 600_000, 10)]
    const info = bigSpendInfo(600_000, txs, DEFAULT_INCOME, NOW)
    expect(info.big).toBe(true)
    expect(info.perDay).toBe(Math.round(400_000 / info.daysLeft))
  })

  it('un gasto chico no es grande', () => {
    const info = bigSpendInfo(20_000, [tx('income', 1_000_000, 1), tx('expense', 20_000, 10)], DEFAULT_INCOME, NOW)
    expect(info.big).toBe(false)
  })

  it('si ya se pasó, el plan por día es 0; sin saber lo que entra, no hay plan', () => {
    expect(bigSpendInfo(700_000, [tx('income', 500_000, 1), tx('expense', 700_000, 10)], DEFAULT_INCOME, NOW).perDay).toBe(0)
    expect(bigSpendInfo(400_000, [tx('expense', 400_000, 10)], DEFAULT_INCOME, NOW).perDay).toBeNull()
  })

  it('los gastos marcados de una sola vez no restan del plan', () => {
    const txs = [tx('income', 1_000_000, 1), tx('expense', 600_000, 9, { oneOff: true }), tx('expense', 100_000, 10)]
    const info = bigSpendInfo(100_000, txs, DEFAULT_INCOME, NOW)
    expect(info.perDay).toBe(Math.round(900_000 / info.daysLeft))
  })
})
