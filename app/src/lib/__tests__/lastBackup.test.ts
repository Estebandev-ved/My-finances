import { beforeEach, describe, expect, it } from 'vitest'
import { snoozeBackupNudge, staleBackupDays } from '../lastBackup'

const DAY = 86_400_000
const now = Date.UTC(2026, 10, 10)

describe('staleBackupDays', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    ;(globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    }
  })

  it('no avisa con pocos datos ni con respaldo reciente', () => {
    expect(staleBackupDays(2, now, now - 10 * DAY)).toBeNull()
    expect(staleBackupDays(50, now, now - 1 * DAY)).toBeNull()
  })

  it('no avisa si aún no se sabe cuándo fue el último', () => {
    expect(staleBackupDays(50, now, null)).toBeNull()
  })

  it('avisa desde los 3 días', () => {
    expect(staleBackupDays(50, now, now - 3 * DAY)).toBe(3)
    expect(staleBackupDays(50, now, now - 9 * DAY)).toBe(9)
  })

  it('respeta "recordármelo mañana"', () => {
    snoozeBackupNudge(now)
    expect(staleBackupDays(50, now, now - 9 * DAY)).toBeNull()
    expect(staleBackupDays(50, now + 2 * DAY, now - 9 * DAY)).toBe(11)
  })
})
