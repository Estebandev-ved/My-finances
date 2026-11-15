import { describe, expect, it } from 'vitest'
import { EMPTY_STATE, MAX_SNOOZES, POLLS, POLL_GAP, SNOOZE_FOR, nextPoll, withAnswered, withSnooze, type PollContext } from '../microPolls'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 10, 20, 15)
const ctx = (over: Partial<PollContext> = {}): PollContext => ({ now: NOW, activeDays: 6, firstTxAt: NOW - 10 * DAY, hasDebts: false, pathDays: 0, ...over })

describe('preguntas de un toque', () => {
  it('no molesta a quien lleva pocos días de uso', () => {
    expect(nextPoll(EMPTY_STATE, ctx({ activeDays: 2 }))).toBeNull()
    expect(nextPoll(EMPTY_STATE, ctx({ firstTxAt: NOW - DAY }))).toBeNull()
    expect(nextPoll(EMPTY_STATE, ctx({ firstTxAt: null }))).toBeNull()
  })

  it('empieza por la primera pregunta y sigue en orden', () => {
    expect(nextPoll(EMPTY_STATE, ctx())?.id).toBe('helps')
    const s1 = withAnswered(EMPTY_STATE, 'helps', NOW - 3 * DAY)
    expect(nextPoll(s1, ctx())?.id).toBe('easy')
  })

  it('espera al menos 2 días entre una pregunta y la siguiente', () => {
    const s = withAnswered(EMPTY_STATE, 'helps', NOW - POLL_GAP + 1000)
    expect(nextPoll(s, ctx())).toBeNull()
    expect(nextPoll(withAnswered(EMPTY_STATE, 'helps', NOW - POLL_GAP - 1000), ctx())?.id).toBe('easy')
  })

  it('una pregunta contestada no vuelve', () => {
    let s = EMPTY_STATE
    for (const [i, p] of POLLS.entries()) s = withAnswered(s, p.id, NOW - (POLLS.length - i + 3) * DAY)
    expect(nextPoll(s, ctx({ hasDebts: true, pathDays: 5 }))).toBeNull()
  })

  it('"Ahora no" la pospone una semana y la deja tras 2 veces; mientras tanto sale otra', () => {
    const s1 = withSnooze(EMPTY_STATE, 'helps', NOW - 3 * DAY)
    expect(nextPoll(s1, ctx())?.id).toBe('easy') // helps pospuesta, pasa a la siguiente
    const s2 = withSnooze({ ...s1, last: 0 }, 'helps', NOW - SNOOZE_FOR - 3 * DAY)
    expect(s2.snoozed.helps.times).toBe(2)
    const done = { ...s2, last: 0 }
    expect(nextPoll(done, ctx({ now: NOW + 30 * DAY, firstTxAt: NOW - 40 * DAY }))?.id).not.toBe('helps') // ya no insiste
    expect(MAX_SNOOZES).toBe(2)
  })

  it('después de una semana, la pospuesta vuelve a tocar', () => {
    const s = withSnooze(EMPTY_STATE, 'helps', NOW - SNOOZE_FOR - 1000)
    expect(nextPoll({ ...s, last: 0 }, ctx())?.id).toBe('helps')
  })

  it('las preguntas de deudas y de ruta solo salen si aplican', () => {
    let s = EMPTY_STATE
    for (const id of ['helps', 'easy', 'recommend', 'titi']) s = withAnswered(s, id, NOW - 5 * DAY)
    expect(nextPoll(s, ctx({ hasDebts: false, pathDays: 0 }))?.id).toBe('emails')
    expect(nextPoll(s, ctx({ pathDays: 3 }))?.id).toBe('path')
    expect(nextPoll(withAnswered(s, 'path', NOW - 5 * DAY), ctx({ hasDebts: true }))?.id).toBe('debts')
  })

  it('la pregunta de "Mercado hoy" solo sale a quien abrió la tarjeta al menos 2 veces', () => {
    let s = EMPTY_STATE
    for (const id of ['helps', 'easy', 'recommend', 'titi', 'emails']) s = withAnswered(s, id, NOW - 5 * DAY)
    expect(nextPoll(s, ctx())).toBeNull()
    expect(nextPoll(s, ctx({ marketOpens: 1 }))).toBeNull()
    expect(nextPoll(s, ctx({ marketOpens: 2 }))?.id).toBe('market')
  })
})
