import { describe, expect, it } from 'vitest'
import type { Tx } from '../db'
import { moodRadar } from '../moodRadar'

const at = (iso: string) => Date.parse(`${iso}T12:00:00-05:00`)
const NOW = at('2026-11-10')
let n = 0
const spend = (iso: string, amount: number, mood?: string, over: Partial<Tx> = {}): Tx => ({ id: ++n, type: 'expense', amount, category: 'Comida', accountId: 1, date: at(iso), mood, ...over })

describe('radar de gastos emocionales', () => {
  it('con pocos gastos con emoción no dice nada', () => {
    const r = moodRadar([spend('2026-11-09', 10_000, 'bored'), spend('2026-11-08', 10_000, 'bored'), spend('2026-11-07', 10_000)], NOW)
    expect(r.enough).toBe(false)
    expect(r.tagged).toBe(2)
    expect(r.total).toBe(3)
    expect(r.insights).toEqual([])
  })

  it('encuentra la emoción que más pesa y el día que se repite', () => {
    // 6 de 8 estresado y 4 de esos 6 fueron en viernes
    const fridays = ['2026-11-06', '2026-10-30', '2026-10-23', '2026-10-16']
    const txs = [...fridays.map((d) => spend(d, 20_000, 'stressed')), spend('2026-11-03', 20_000, 'stressed'), spend('2026-11-04', 20_000, 'stressed'), spend('2026-11-02', 20_000, 'happy'), spend('2026-10-28', 20_000, 'bored')]
    const r = moodRadar(txs, NOW)
    expect(r.enough).toBe(true)
    expect(r.rows[0]).toMatchObject({ id: 'stressed', count: 6 })
    expect(r.insights[0]).toContain('75 %')
    expect(r.insights[0]).toContain('estresado')
    expect(r.insights.some((t) => t.includes('viernes') && t.includes('67 %'))).toBe(true)
  })

  it('avisa cuando una emoción hace los gastos mucho más caros, sin tocar ingresos ni gastos viejos', () => {
    const txs = [
      spend('2026-11-09', 150_000, 'anxious'),
      spend('2026-11-08', 150_000, 'anxious'),
      spend('2026-11-07', 150_000, 'anxious'),
      spend('2026-11-06', 10_000, 'bored'),
      spend('2026-11-05', 10_000, 'bored'),
      spend('2026-11-04', 10_000, 'bored'),
      spend('2026-11-03', 10_000, 'happy'),
      spend('2026-09-01', 999_999, 'happy'), // fuera de los 30 días
      spend('2026-11-02', 500_000, 'happy', { type: 'income' }), // no es gasto
    ]
    const r = moodRadar(txs, NOW)
    expect(r.tagged).toBe(7)
    expect(r.insights.some((t) => t.includes('ansioso') && t.includes('más caro'))).toBe(true)
  })

  it('ignora emociones desconocidas y, si no hay patrón, lo dice con calma', () => {
    const txs = [
      spend('2026-11-09', 10_000, 'bored'),
      spend('2026-11-08', 10_000, 'stressed'),
      spend('2026-11-07', 10_000, 'happy'),
      spend('2026-11-06', 10_000, 'anxious'),
      spend('2026-11-05', 10_000, 'pressured'),
      spend('2026-11-04', 10_000, 'enojado'),
    ]
    const r = moodRadar(txs, NOW)
    expect(r.tagged).toBe(5)
    expect(r.insights).toHaveLength(1)
    expect(r.insights[0]).toContain('sin un patrón claro')
  })
})
