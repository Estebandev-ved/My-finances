import { describe, expect, it } from 'vitest'
import { extrasFromIds } from '../world'
import { shareCaption } from '../worldShare'
import { cleanView, giftsFrom, viewPayload } from '../worldVisit'

describe('lo que se publica del mundo', () => {
  it('solo sale lo permitido y se recorta lo raro', () => {
    const v = viewPayload({ name: '  Ana  ', stage: 99, streak: -3, level: 0, items: ['garden', 'garden', 'hack', 'fruit'], roof: 'rojo' }, 123)
    expect(v).toEqual({ name: 'Ana', stage: 1, streak: 0, level: 1, items: ['garden', 'fruit'], roof: '', at: 123 })
    expect(Object.keys(v).sort()).toEqual(['at', 'items', 'level', 'name', 'roof', 'stage', 'streak'])
  })

  it('un nombre vacío queda como "Alguien" y el largo se acota', () => {
    expect(viewPayload({ name: '   ', stage: 2, streak: 1, level: 2, items: [], roof: '#258374' }, 1).name).toBe('Alguien')
    expect(viewPayload({ name: 'x'.repeat(90), stage: 2, streak: 1, level: 2, items: [], roof: '' }, 1).name).toHaveLength(40)
  })

  it('un mundo leído de la nube con basura no rompe nada', () => {
    expect(cleanView(null)).toBeNull()
    expect(cleanView('x')).toBeNull()
    const v = cleanView({ name: 5, stage: 'siete', streak: 1e9, level: 3.5, items: ['garden', 9, 'nada'], roof: '#8e5bd6', balance: 5_000_000 })
    expect(v).toMatchObject({ name: 'Alguien', stage: 1, streak: 0, level: 1, items: ['garden'], roof: '#8e5bd6' })
    expect(v).not.toHaveProperty('balance')
  })

  it('los objetos de un mundo ajeno se dibujan solo si son conocidos', () => {
    const e = extrasFromIds(['garden', 'inventado'])
    expect(e.filter((x) => x.unlocked).map((x) => x.id)).toEqual(['garden'])
    expect(e.every((x) => !x.ready)).toBe(true)
  })

  it('las flores y estrellas de las visitas se dibujan (máximo 6) y los saludos no', () => {
    const v = (kind: 'flor' | 'estrella' | 'saludo') => ({ uid: kind + Math.random(), name: 'x', kind, at: 1 })
    expect(giftsFrom([v('flor'), v('saludo'), v('estrella')])).toEqual(['flor', 'estrella'])
    expect(giftsFrom(Array.from({ length: 10 }, () => v('flor')))).toHaveLength(6)
  })
})

describe('foto del mundo', () => {
  it('el pie de foto solo lleva etapa y racha', () => {
    expect(shareCaption({ stageName: 'Casa con jardín', streak: 12 })).toBe('Casa con jardín · Racha de 12 días')
    expect(shareCaption({ stageName: 'Tu carpa', streak: 1 })).toBe('Tu carpa')
    expect(shareCaption({ stageName: 'Tu carpa', streak: 5 })).not.toMatch(/\$|COP|pesos/i)
  })
})
