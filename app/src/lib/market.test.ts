import { describe, expect, it } from 'vitest'
import { cleanSymbol, emergencySaved, monthlyAverages, reviewPurchase } from './market'

const DAY = 86_400_000
const base = { amount: 100_000, free: 2_000_000, emergency: 3_000_000, monthlyExpense: 1_000_000, monthlyIncome: 2_000_000, flexible: false }

describe('reviewPurchase', () => {
  it('da luz verde cuando todo está sano', () => {
    const r = reviewPurchase(base)
    expect(r.verdict).toBe('ok')
    expect(r.checks.every((c) => c.level === 'ok')).toBe(true)
  })
  it('frena si no alcanza con lo libre', () => {
    const r = reviewPurchase({ ...base, amount: 3_000_000, free: 1_000_000 })
    expect(r.verdict).toBe('stop')
    expect(r.checks.find((c) => c.id === 'left')?.level).toBe('stop')
  })
  it('pide más colchón si el ingreso es variable', () => {
    const r = reviewPurchase({ ...base, flexible: true })
    expect(r.checks.find((c) => c.id === 'cushion')?.level).toBe('warn')
    expect(r.verdict).toBe('wait')
  })
  it('sin datos de gasto o ingreso avisa en vez de aprobar', () => {
    const r = reviewPurchase({ ...base, monthlyExpense: 0, monthlyIncome: 0 })
    expect(r.verdict).toBe('wait')
  })
  it('frena si pone más del 25 % de su ingreso', () => {
    expect(reviewPurchase({ ...base, amount: 600_000 }).checks.find((c) => c.id === 'share')?.level).toBe('stop')
  })
})

describe('monthlyAverages', () => {
  it('promedia 90 días y deja por fuera lo viejo y lo futuro', () => {
    const now = 1_800_000_000_000
    const a = monthlyAverages(
      [
        { type: 'expense', amount: 300, date: now - DAY },
        { type: 'income', amount: 900, date: now - 5 * DAY },
        { type: 'expense', amount: 999, date: now - 100 * DAY },
        { type: 'income', amount: 999, date: now + DAY },
      ],
      now,
    )
    expect(a).toEqual({ expense: 100, income: 300 })
  })
})

describe('emergencySaved', () => {
  it('suma solo metas y bolsillos de ahorro de imprevistos', () => {
    const n = emergencySaved([{ name: 'Fondo de emergencia', saved: 500 }, { name: 'Viaje', saved: 900 }], [{ name: 'Colchón', kind: 'save', saved: 200 }, { name: 'Imprevistos', kind: 'spend', saved: 700 }])
    expect(n).toBe(700)
  })
})

describe('cleanSymbol', () => {
  it('acepta símbolos normales y rechaza basura', () => {
    expect(cleanSymbol(' aapl ')).toBe('AAPL')
    expect(cleanSymbol('ECOPETROL.CL')).toBe('ECOPETROL.CL')
    expect(cleanSymbol('<script>')).toBeNull()
    expect(cleanSymbol('')).toBeNull()
  })
})
