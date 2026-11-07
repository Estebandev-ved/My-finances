import { describe, expect, it } from 'vitest'
import type { Tx } from '../db'
import { dailyPath, nextLesson, nextStep, type PathInput } from '../dailyPath'
import { computeGame, streaks } from '../game'
import { LESSONS } from '../lessons'

const DAY = 86_400_000
const NOW = new Date(2026, 10, 10, 15).getTime()
const TODAY = new Date(2026, 10, 10).getTime()
const base: PathInput = { loggedToday: false, reviewedToday: false, lessons: {}, todayStart: TODAY, hasBudget: true, hasGoals: true }
const tx = (daysAgo: number): Tx => ({ id: daysAgo, type: 'expense', amount: 1000, category: 'Otro', accountId: 1, date: NOW - daysAgo * DAY })

describe('ruta diaria', () => {
  it('empieza con los tres pasos pendientes y avanza en orden', () => {
    const steps = dailyPath(base)
    expect(steps.map((s) => s.id)).toEqual(['log', 'review', 'lesson'])
    expect(steps.every((s) => !s.done)).toBe(true)
    expect(nextStep(steps)?.id).toBe('log')
    expect(nextStep(dailyPath({ ...base, loggedToday: true }))?.id).toBe('review')
    expect(nextStep(dailyPath({ ...base, loggedToday: true, reviewedToday: true }))?.id).toBe('lesson')
  })

  it('la lección de hoy cuenta; una de ayer no', () => {
    expect(dailyPath({ ...base, lessons: { [LESSONS[0].id]: TODAY + 1000 } })[2].done).toBe(true)
    expect(dailyPath({ ...base, lessons: { [LESSONS[0].id]: TODAY - 1000 } })[2].done).toBe(false)
  })

  it('el paso de lección apunta a la próxima sin hacer, y no traba si ya hizo todas', () => {
    expect(nextLesson({ [LESSONS[0].id]: 1 })?.id).toBe(LESSONS[1].id)
    expect(dailyPath({ ...base, lessons: { [LESSONS[0].id]: 1 } })[2].to).toBe(`/mas/logros?leccion=${LESSONS[1].id}`)
    const all = Object.fromEntries(LESSONS.map((l) => [l.id, 1]))
    expect(dailyPath({ ...base, lessons: all })[2].done).toBe(true)
    expect(nextStep(dailyPath({ ...base, loggedToday: true, reviewedToday: true, lessons: all }))).toBeUndefined()
  })

  it('"mira cómo vas" va a lo que la persona usa', () => {
    expect(dailyPath(base)[1].to).toBe('/mas/presupuesto')
    expect(dailyPath({ ...base, hasBudget: false })[1].to).toBe('/mas/metas')
    expect(dailyPath({ ...base, hasBudget: false, hasGoals: false })[1].to).toBe('/movimientos')
  })
})

const daysAgo = (...ns: number[]) => ns.map(tx)

describe('escudo de racha', () => {
  it('sin escudo, un día sin anotar rompe la racha', () => {
    expect(streaks(daysAgo(10, 9, 8, 7, 6, 5, 3, 2, 1), NOW, []).current).toBe(3)
  })

  it('7 días seguidos dan un escudo que cubre un día sin anotar', () => {
    // 7 días seguidos (hace 12 a 6), falla hace 5, sigue hace 4,3,2,1
    const txs = daysAgo(12, 11, 10, 9, 8, 7, 6, 4, 3, 2, 1)
    const s = streaks(txs, NOW, [])
    expect(s.current).toBe(11) // 7 + 4 días anotados; el día cubierto no suma pero tampoco rompe
    expect(s.shields).toBe(0)
  })

  it('con 7 de racha y ayer sin anotar, el escudo la salva hasta hoy', () => {
    const txs = daysAgo(9, 8, 7, 6, 5, 4, 3) // 7 seguidos, termina hace 3 → gap 3: no lo cubre
    expect(streaks(txs, NOW, []).current).toBe(0)
    const ok = daysAgo(8, 7, 6, 5, 4, 3, 2) // 7 seguidos, termina anteayer, ayer falló
    const s = streaks(ok, NOW, [])
    expect(s.shielded).toBe(true)
    expect(s.current).toBe(7)
    expect(s.shields).toBe(0)
  })

  it('guarda máximo 2 escudos', () => {
    const txs = Array.from({ length: 30 }, (_, i) => tx(30 - i)) // 30 días seguidos
    expect(streaks(txs, NOW, []).shields).toBe(2)
  })
})

describe('"hoy no gasté" y la racha', () => {
  it('un día sin gasto marcado mantiene la racha', () => {
    const txs = [tx(3), tx(2)]
    expect(streaks(txs, NOW, []).current).toBe(0) // ayer no anotó: la racha se había roto
    expect(streaks(txs, NOW, [NOW - DAY]).current).toBe(3)
    expect(streaks(txs, NOW, [NOW - DAY, NOW]).current).toBe(4)
  })

  it('marcar hoy cuenta como anotado hoy', () => {
    const input = { txs: [tx(1)], goals: [], pockets: [], lessons: {}, claimed: [], now: NOW }
    expect(computeGame(input).loggedToday).toBe(false)
    expect(computeGame({ ...input, quiet: [NOW] }).loggedToday).toBe(true)
  })
})
