import { describe, expect, it } from 'vitest'
import { navDirection } from '../navDirection'

describe('navDirection', () => {
  it('entrar a una pantalla hija va adelante y salir va atrás', () => {
    expect(navDirection('/mas', '/mas/metas')).toBe('forward')
    expect(navDirection('/mas/metas', '/mas')).toBe('back')
    expect(navDirection('/', '/mapa/duelo')).toBe('forward')
  })

  it('entre pestañas sigue el orden de la barra', () => {
    expect(navDirection('/', '/ahorro')).toBe('forward')
    expect(navDirection('/mas', '/mapa')).toBe('back')
  })

  it('saltos laterales usan la profundidad o solo fundido', () => {
    expect(navDirection('/mas/metas', '/movimientos')).toBe('back')
    expect(navDirection('/movimientos', '/negocios')).toBe('fade')
    expect(navDirection('/mas', '/mas')).toBe('fade')
  })
})
