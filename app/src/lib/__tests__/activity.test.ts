import { describe, expect, it } from 'vitest'
import { activityReport } from '../activity'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 10, 12, 17)
const row = (name: string, createdDaysAgo: number | null, seenDaysAgo: number | null) => ({
  name,
  createdAt: createdDaysAgo === null ? null : NOW - createdDaysAgo * DAY,
  lastSeen: seenDaysAgo === null ? null : NOW - seenDaysAgo * DAY,
})

describe('actividad de todos', () => {
  const rows = [row('Ana', 40, 0.2), row('Beto', 20, 6), row('Cami', 10, 10), row('Dani', 5, 5), row('Eli', 0.5, 0.5), row('Fer', null, null)]
  const r = activityReport(rows, NOW)

  it('cuenta activos y nuevos', () => {
    expect(r.total).toBe(6)
    expect(r.active1).toBe(2)
    expect(r.active7).toBe(4)
    expect(r.active30).toBe(5)
    expect(r.new7).toBe(2)
    expect(r.new30).toBe(4)
  })

  it('retención aproximada por antigüedad', () => {
    // Cami y Dani se vieron por última vez el mismo día que se registraron: no cuentan como que volvieron
    expect(r.retention[0]).toMatchObject({ day: 1, eligible: 4, kept: 2, pct: 50 })
    expect(r.retention[1]).toMatchObject({ day: 7, eligible: 3, kept: 2, pct: 67 })
    expect(r.retention[2]).toMatchObject({ day: 30, eligible: 1, kept: 1, pct: 100 })
  })

  it('detecta quién se aleja y quién nunca volvió', () => {
    expect(r.drifting.map((d) => d.name)).toEqual(['Beto'])
    expect(r.neverBack).toBe(2)
  })

  it('registros de los últimos 14 días', () => {
    expect(r.signups14[13]).toBe(1)
    expect(r.signups14[8]).toBe(1)
    expect(r.signups14.reduce((s, v) => s + v, 0)).toBe(3)
  })
})
