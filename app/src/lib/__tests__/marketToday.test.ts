import { describe, expect, it } from 'vitest'
import { marketStage } from '../market'
import { changeVsPrevious, futureValue, marketIdea, recordRate } from '../marketToday'

describe('dólar de cada día', () => {
  it('guarda un punto por día y solo los últimos 14', () => {
    let h = recordRate([], '2026-11-01', 4000)
    h = recordRate(h, '2026-11-01', 4010)
    expect(h).toEqual([{ day: '2026-11-01', rate: 4010 }])
    for (let d = 2; d <= 20; d++) h = recordRate(h, `2026-11-${String(d).padStart(2, '0')}`, 4000 + d)
    expect(h).toHaveLength(14)
    expect(h[h.length - 1].day).toBe('2026-11-20')
  })

  it('compara con el último día anterior, no con hoy', () => {
    const h = [
      { day: '2026-11-10', rate: 4000 },
      { day: '2026-11-12', rate: 4100 },
    ]
    const c = changeVsPrevious(h, '2026-11-12', 4100)
    expect(c?.diff).toBe(100)
    expect(c?.pct).toBeCloseTo(2.5)
  })

  it('sin día anterior no inventa un cambio', () => {
    expect(changeVsPrevious([], '2026-11-12', 4100)).toBeNull()
    expect(changeVsPrevious([{ day: '2026-11-12', rate: 4100 }], '2026-11-12', 4100)).toBeNull()
  })
})

describe('futureValue', () => {
  it('sin tasa es solo sumar; con tasa da más', () => {
    expect(futureValue(100_000, 12, 0)).toBe(1_200_000)
    const v = futureValue(100_000, 12, 0.1)
    expect(v).toBeGreaterThan(1_200_000)
    expect(v).toBeLessThan(1_300_000)
  })
  it('monto o meses vacíos dan 0', () => {
    expect(futureValue(0, 12, 0.1)).toBe(0)
    expect(futureValue(100, 0, 0.1)).toBe(0)
  })
})

describe('marketIdea', () => {
  const base = { free: 2_000_000, emergency: 0, monthlyExpense: 1_000_000, flexible: false }
  it('sin colchón: primero colchón, sin simulación', () => {
    const i = marketIdea(marketStage(base))
    expect(i.kind).toBe('cushion')
    expect(i.sim).toBeUndefined()
  })
  it('colchón a medias: avisa lo que falta', () => {
    const i = marketIdea(marketStage({ ...base, emergency: 1_500_000 }))
    expect(i.kind).toBe('building')
    expect(i.body).toContain('Te faltan')
  })
  it('colchón al día con plata libre: simula con el rango bajo y alto', () => {
    const i = marketIdea(marketStage({ ...base, emergency: 3_000_000 }))
    expect(i.kind).toBe('ready')
    expect(i.sim!.monthly).toBe(200_000)
    expect(i.sim!.high).toBeGreaterThan(i.sim!.low)
  })
  it('colchón al día pero casi sin libre: no simula', () => {
    const i = marketIdea(marketStage({ ...base, free: 0, emergency: 3_000_000 }))
    expect(i.kind).toBe('small')
    expect(i.sim).toBeUndefined()
  })
})
