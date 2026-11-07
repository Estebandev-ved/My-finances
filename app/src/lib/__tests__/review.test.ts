import { describe, expect, it } from 'vitest'
import { firstName, looksPersonal, reviewDue, reviewStatus } from '../review'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 10, 10)

describe('reseñas', () => {
  it('se invita desde los 5 días y si volvió al menos otro día', () => {
    expect(reviewDue(NOW - 5 * DAY, 2, NOW)).toBe(true)
    expect(reviewDue(NOW - 30 * DAY, 9, NOW)).toBe(true)
    expect(reviewDue(NOW - 4 * DAY, 4, NOW)).toBe(false)
    expect(reviewDue(NOW - 10 * DAY, 1, NOW)).toBe(false)
    expect(reviewDue(null, 0, NOW)).toBe(false)
  })

  it('sale sola solo con permiso, 4–5 estrellas y sin datos personales', () => {
    const ok = { stars: 5, text: 'Me ayudó mucho', publicOk: true }
    expect(reviewStatus(ok)).toBe('approved')
    expect(reviewStatus({ ...ok, stars: 4 })).toBe('approved')
    expect(reviewStatus({ ...ok, stars: 3 })).toBe('pending')
    expect(reviewStatus({ ...ok, publicOk: false })).toBe('pending')
    expect(reviewStatus({ ...ok, text: 'escríbeme a ana@mail.com' })).toBe('pending')
    expect(reviewStatus(ok, 'hidden')).toBe('pending')
    expect(reviewStatus(ok, 'approved')).toBe('approved')
  })

  it('detecta correos, enlaces y teléfonos', () => {
    expect(looksPersonal('mi cel 3001234567')).toBe(true)
    expect(looksPersonal('mira https://x.co')).toBe(true)
    expect(looksPersonal('www.algo.com')).toBe(true)
    expect(looksPersonal('Gasté 50 mil y la app me ayudó')).toBe(false)
  })

  it('el nombre público es solo el primero', () => {
    expect(firstName('  Ana María Pérez ')).toBe('Ana')
    expect(firstName('')).toBe('')
    expect(firstName('x'.repeat(50))).toHaveLength(30)
  })
})
