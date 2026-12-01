import { describe, expect, it } from 'vitest'
import { DUEL_BANK, DUEL_LENGTH, duelOfDay } from '../duel'
import { BOSS_NEED, bossKey, dailyPath, rotatingIds, weekDays, weekDone, type PathInput } from '../dailyPath'

const base: PathInput = { loggedToday: false, reviewedToday: false, lessons: {}, todayStart: 0, hasBudget: true, hasGoals: true }

describe('duelo relámpago', () => {
  it('da 5 preguntas distintas y siempre las mismas para el mismo día', () => {
    const q = duelOfDay('2026-11-17')
    expect(q).toHaveLength(DUEL_LENGTH)
    expect(new Set(q.map((x) => x.a + x.b)).size).toBe(DUEL_LENGTH)
    expect(duelOfDay('2026-11-17')).toEqual(q)
  })
  it('la respuesta correcta es siempre el lado que cuesta más', () => {
    for (const day of ['2026-01-01', '2026-06-15', '2026-11-17', '2027-02-28']) {
      for (const q of duelOfDay(day)) {
        const big = DUEL_BANK.find((p) => p.big === (q.answer === 'a' ? q.a : q.b))
        expect(big).toBeDefined()
        expect(q.answer === 'a' ? q.b : q.a).toBe(big!.small)
      }
    }
  })
})

describe('misiones del día', () => {
  it('siempre trae "Anota tu día" y dos misiones distintas que rotan', () => {
    const seen = new Set<string>()
    for (let d = 1; d <= 8; d++) {
      const day = `2026-11-${String(d).padStart(2, '0')}`
      const ids = dailyPath({ ...base, day }).map((s) => s.id)
      expect(ids[0]).toBe('log')
      expect(ids[1]).not.toBe(ids[2])
      expect(rotatingIds(day)).toEqual([ids[1], ids[2]])
      ids.forEach((i) => seen.add(i))
    }
    expect(seen).toEqual(new Set(['log', 'review', 'predict', 'duel', 'lesson']))
  })
  it('predecir y duelo se marcan como hechos', () => {
    const day = '2026-11-17'
    const [a, b] = rotatingIds(day)
    const steps = dailyPath({ ...base, day, predictedToday: true, duelToday: true })
    for (const id of [a, b]) {
      if (id === 'predict' || id === 'duel') expect(steps.find((s) => s.id === id)?.done).toBe(true)
    }
  })
})

describe('semana y jefe', () => {
  it('weekDays va de lunes a domingo', () => {
    expect(weekDays('2026-11-17')).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'])
    expect(weekDays('2026-11-22')[0]).toBe('2026-11-16')
    expect(weekDays('2026-11-16')[6]).toBe('2026-11-22')
  })
  it('cuenta los días completos de la semana y arma la clave del jefe', () => {
    expect(weekDone(['2026-11-16', '2026-11-18', '2026-11-30'], '2026-11-20')).toBe(2)
    expect(bossKey('2026-11-20')).toBe('jefe:2026-11-16')
    expect(BOSS_NEED).toBe(5)
  })
})
