import { describe, expect, it } from 'vitest'
import { usualHour } from '../usualHour'

const DAY = 86_400_000
// 12 de noviembre de 2026, 12:00 hora de Colombia = 17:00 UTC
const NOW = Date.UTC(2026, 10, 12, 17)
const at = (daysAgo: number, bogotaHour: number) => ({ date: Date.UTC(2026, 10, 12 - daysAgo, bogotaHour + 5) })

describe('hora habitual', () => {
  it('es la hora más frecuente (en hora de Colombia)', () => {
    expect(usualHour([at(1, 20), at(2, 20), at(3, 20), at(4, 13), at(5, 13), at(6, 8)], NOW)).toBe(20)
  })

  it('con pocos movimientos no se sabe', () => {
    expect(usualHour([at(1, 20), at(2, 20)], NOW)).toBeNull()
  })

  it('no cuenta lo de hace más de 30 días ni el futuro', () => {
    const old = Array.from({ length: 8 }, (_, i) => ({ date: NOW - (40 + i) * DAY }))
    expect(usualHour(old, NOW)).toBeNull()
    expect(usualHour([...old, at(1, 9), at(2, 9), at(3, 9), at(4, 9), at(5, 9), { date: NOW + DAY }], NOW)).toBe(9)
  })

  it('en empate gana la hora más reciente', () => {
    expect(usualHour([at(1, 7), at(2, 7), at(3, 19), at(4, 19), at(5, 7), at(6, 19)], NOW)).toBe(7)
  })
})
