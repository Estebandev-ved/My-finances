import { describe, expect, it } from 'vitest'
import { emptyUsage, recordSeconds, screenOf, summarizeUsage } from '../usage'
import { aggregateUsage, churnRisk } from '../usageReport'

const DAY = 86_400_000
// 12 de noviembre de 2026, 20:00 hora de Colombia = 01:00 UTC del 13
const NOW = Date.UTC(2026, 10, 13, 1)

describe('medición de uso', () => {
  it('suma segundos por día, hora de Colombia y pantalla', () => {
    let s = recordSeconds(emptyUsage(), NOW, 5, 'inicio')
    s = recordSeconds(s, NOW + 5000, 5, 'metas')
    const d = s.days['2026-11-12']
    expect(d.s).toBe(10)
    expect(d.h[20]).toBe(10)
    expect(d.sc).toEqual({ inicio: 5, metas: 5 })
  })

  it('cuenta una sesión nueva solo tras 30 minutos sin uso', () => {
    let s = recordSeconds(emptyUsage(), NOW, 5, 'inicio')
    s = recordSeconds(s, NOW + 60_000, 5, 'inicio')
    expect(s.days['2026-11-12'].n).toBe(1)
    s = recordSeconds(s, NOW + 40 * 60_000, 5, 'inicio')
    expect(s.days['2026-11-12'].n).toBe(2)
  })

  it('guarda solo 30 días y no muta el estado anterior', () => {
    const old = recordSeconds(emptyUsage(), NOW - 40 * DAY, 5, 'inicio')
    const next = recordSeconds(old, NOW, 5, 'inicio')
    expect(Object.keys(next.days)).toEqual(['2026-11-12'])
    expect(Object.keys(old.days)).toHaveLength(1)
  })

  it('el resumen no incluye nada más que minutos y nombres de pantalla', () => {
    let s = emptyUsage()
    for (let i = 0; i < 12; i++) s = recordSeconds(s, NOW - 2 * DAY + i * 5000, 5, 'ahorro')
    s = recordSeconds(s, NOW, 600, 'inicio')
    const u = summarizeUsage(s, NOW)!
    expect(u.days14).toHaveLength(14)
    expect(u.days14[13]).toBe(10)
    expect(u.days14[11]).toBe(1)
    expect(u.hours[20]).toBe(11)
    expect(u.screens[0]).toEqual({ k: 'inicio', m: 10 })
    expect(summarizeUsage(emptyUsage(), NOW)).toBeNull()
  })

  it('las pantallas nunca llevan identificadores', () => {
    expect(screenOf('/')).toBe('inicio')
    expect(screenOf('/mas/logros')).toBe('mas')
    expect(screenOf('/movimientos/ab12CD')).toBe('movimientos')
    expect(screenOf('/AbC123xyz')).toBe('otra')
  })
})

describe('reporte del grupo', () => {
  it('riesgo de alejarse', () => {
    expect(churnRisk(5, 5, 1)).toBe('bajo')
    expect(churnRisk(5, 5, 8)).toBe('alto')
    expect(churnRisk(1, 6, 1)).toBe('alto')
    expect(churnRisk(4, 6, 1)).toBe('medio')
    expect(churnRisk(0, 0, 0)).toBe('bajo')
  })

  it('suma el grupo, halla la hora pico y proyecta con tope', () => {
    const mk = (name: string, per: number, hour: number) => ({
      name,
      seen: NOW,
      usage: { hours: Object.assign(new Array(24).fill(0), { [hour]: 100 }), week: [0, 10, 0, 0, 0, 0, 0], days14: [...new Array(7).fill(per), ...new Array(7).fill(per * 2)], sessions7: 7, screens: [{ k: 'inicio', m: 10 }] },
    })
    const r = aggregateUsage([mk('Ana', 5, 20), mk('Beto', 5, 20)], NOW)
    expect(r.n).toBe(2)
    expect(r.peakHour).toBe(20)
    expect(r.avgPerDay).toBe(10)
    expect(r.change).toBe(100)
    expect(r.forecast).toBe(14) // 10 × 1,4: la subida se limita a +40 %
    expect(r.slots.find((s) => s.k === 'Noche')?.pct).toBe(100)
    expect(r.screens[0]).toEqual({ k: 'inicio', m: 20 })
  })
})
