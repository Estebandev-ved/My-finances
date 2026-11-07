import { describe, expect, it } from 'vitest'
import { bogotaIso } from '../clock'

describe('bogotaIso', () => {
  it('a las 11 p. m. en Bogotá sigue siendo el mismo día (UTC ya es el siguiente)', () => {
    expect(bogotaIso(Date.UTC(2026, 9, 31, 4, 0))).toBe('2026-10-30') // 11 p. m. del 30 en Bogotá
    expect(bogotaIso(Date.UTC(2026, 9, 31, 5, 0))).toBe('2026-10-31') // medianoche en Bogotá
  })
  it('cambia de mes a la medianoche de Bogotá', () => {
    expect(bogotaIso(Date.UTC(2026, 10, 1, 4, 59)).slice(0, 7)).toBe('2026-10')
    expect(bogotaIso(Date.UTC(2026, 10, 1, 5, 0)).slice(0, 7)).toBe('2026-11')
  })
})
