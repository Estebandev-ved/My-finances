import { describe, expect, it } from 'vitest'
import type { Pocket, Tx } from '../db'
import { monthlyLimit, pocketPeriodStart, summarize } from '../pockets'

const at = (day: number) => new Date(2026, 10, day, 12).getTime()
const exp = (day: number, amount: number): Tx => ({ id: day, type: 'expense', amount, category: 'Comida', accountId: 1, date: at(day) })
const pocket = (p: Partial<Pocket>): Pocket => ({ id: 1, name: 'Comida', kind: 'spend', limit: 100_000, categories: ['Comida'], createdAt: 0, ...p })

describe('bolsillos por quincena', () => {
  it('la quincena empieza el 1 o el 16', () => {
    expect(pocketPeriodStart({ period: 'half' }, at(10))).toBe(new Date(2026, 10, 1).getTime())
    expect(pocketPeriodStart({ period: 'half' }, at(20))).toBe(new Date(2026, 10, 16).getTime())
    expect(pocketPeriodStart({}, at(20))).toBe(new Date(2026, 10, 1).getTime())
  })

  it('solo cuenta lo gastado en la quincena actual', () => {
    const txs = [exp(3, 60_000), exp(18, 30_000)]
    expect(summarize([pocket({ period: 'half' })], txs, [], at(20)).spend[0].spent).toBe(30_000)
    expect(summarize([pocket({})], txs, [], at(20)).spend[0].spent).toBe(90_000)
  })

  it('el mes pesa doble y los bolsillos mensuales no cambian', () => {
    expect(monthlyLimit({ limit: 100_000, period: 'half' })).toBe(200_000)
    expect(monthlyLimit({ limit: 100_000 })).toBe(100_000)
    expect(summarize([pocket({ period: 'half' }), pocket({ id: 2, name: 'Ocio', categories: ['Ocio'] })], [], [], at(5)).planned).toBe(300_000)
  })
})
