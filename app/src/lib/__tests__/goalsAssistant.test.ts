import { describe, expect, it } from 'vitest'
import type { Goal } from '../db'
import { isGoalDone, normalizeLink, suggestSplit, topicOf } from '../goalsAssistant'

const NOW = Date.UTC(2026, 9, 30, 12)
const DAY = 86_400_000
const goal = (p: Partial<Goal> & { id: number }): Goal => ({ name: `m${p.id}`, target: 1_000_000, saved: 0, createdAt: NOW, ...p })

describe('suggestSplit', () => {
  it('aparta poco a poco: sin fecha pide el 10 % de lo que falta', () => {
    const r = suggestSplit(1_000_000, [goal({ id: 1, target: 1_000_000, saved: 0 })], NOW)
    expect(r).toHaveLength(1)
    expect(r[0].amount).toBe(100_000)
  })

  it('con fecha pide lo que toca por mes', () => {
    const r = suggestSplit(2_000_000, [goal({ id: 1, target: 600_000, saved: 0, deadline: NOW + 90 * DAY })], NOW)
    expect(r[0].amount).toBe(200_000)
    expect(r[0].why).toBe('para llegar a tiempo')
  })

  it('nunca pasa del 20 % de lo que llegó', () => {
    const goals = [goal({ id: 1, deadline: NOW + 30 * DAY }), goal({ id: 2, deadline: NOW + 30 * DAY })]
    const r = suggestSplit(500_000, goals, NOW)
    expect(r.reduce((s, x) => s + x.amount, 0)).toBeLessThanOrEqual(100_000)
    expect(r).toHaveLength(2)
  })

  it('nunca aparta más de lo que falta', () => {
    const r = suggestSplit(10_000_000, [goal({ id: 1, target: 50_000, saved: 49_000, deadline: NOW + 10 * DAY })], NOW)
    expect(r[0].amount).toBeLessThanOrEqual(1_000)
  })

  it('ignora metas cumplidas y plata muy pequeña', () => {
    expect(suggestSplit(1_000_000, [goal({ id: 1, saved: 1_000_000 })], NOW)).toEqual([])
    expect(suggestSplit(3_000, [goal({ id: 1 })], NOW)).toEqual([])
    expect(suggestSplit(1_000_000, [], NOW)).toEqual([])
  })
})

describe('normalizeLink', () => {
  it('completa el https y acepta direcciones válidas', () => {
    expect(normalizeLink('tienda.com/portatil')).toBe('https://tienda.com/portatil')
    expect(normalizeLink(' https://www.mercadolibre.com.co/x?y=1 ')).toBe('https://www.mercadolibre.com.co/x?y=1')
  })

  it('rechaza lo que no es una dirección web segura', () => {
    expect(normalizeLink('')).toBeNull()
    expect(normalizeLink('javascript:alert(1)')).toBeNull()
    expect(normalizeLink('data:text/html,hola')).toBeNull()
    expect(normalizeLink('no es un link')).toBeNull()
    expect(normalizeLink('localhost')).toBeNull()
  })
})

describe('metas', () => {
  it('una meta sin tema cuenta como "otro"', () => {
    expect(topicOf({})).toBe('otro')
    expect(topicOf({ topic: 'tecnologia' })).toBe('tecnologia')
    expect(topicOf({ topic: 'raro' })).toBe('otro')
  })

  it('se cumple cuando lo ahorrado alcanza la meta', () => {
    expect(isGoalDone({ saved: 100, target: 100 })).toBe(true)
    expect(isGoalDone({ saved: 99, target: 100 })).toBe(false)
  })
})
