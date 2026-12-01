import { beforeEach, describe, expect, it } from 'vitest'
import { awayDays, clearComeback, COMEBACK_AFTER_DAYS, comebackDays, noteComeback, readComeback } from '../comeback'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 10, 20, 15)
const ago = (days: number) => NOW - days * DAY

// Los tests corren en node: un localStorage mínimo en memoria
const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  }
})

describe('regalo de regreso', () => {
  it('cuenta los días completos fuera y descarta datos raros', () => {
    expect(awayDays(ago(10), NOW)).toBe(10)
    expect(awayDays(ago(10) - 3_600_000, NOW)).toBe(10)
    expect(awayDays(null, NOW)).toBeNull()
    expect(awayDays(undefined, NOW)).toBeNull()
    expect(awayDays(NOW + DAY, NOW)).toBeNull()
    expect(awayDays(0, NOW)).toBeNull()
  })

  it('solo hay regalo desde los 7 días', () => {
    expect(comebackDays(ago(COMEBACK_AFTER_DAYS - 1), NOW)).toBeNull()
    expect(comebackDays(ago(COMEBACK_AFTER_DAYS), NOW)).toBe(7)
    expect(comebackDays(ago(45), NOW)).toBe(45)
  })

  it('anota el regreso una vez y no lo acumula', () => {
    expect(noteComeback(ago(3), NOW)).toBeNull()
    expect(readComeback(NOW)).toBeNull()
    expect(noteComeback(ago(20), NOW)?.days).toBe(20)
    // abrir de nuevo sin reclamar no pisa el primero
    expect(noteComeback(ago(40), NOW + 1000)?.days).toBe(20)
    clearComeback()
    expect(readComeback(NOW)).toBeNull()
  })

  it('el regalo sin reclamar vence a los 14 días', () => {
    noteComeback(ago(30), NOW)
    expect(readComeback(NOW + 13 * DAY)).not.toBeNull()
    expect(readComeback(NOW + 15 * DAY)).toBeNull()
  })

  it('ignora un valor guardado dañado', () => {
    store.set('myfinance:comeback', '{"days":"mucho"}')
    expect(readComeback(NOW)).toBeNull()
    store.set('myfinance:comeback', 'no es json')
    expect(readComeback(NOW)).toBeNull()
  })
})
