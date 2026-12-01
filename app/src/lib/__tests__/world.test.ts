import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameState } from '../game'
import { computeWorld } from '../world'
import { chestTip, neighborsOf, rufoWorldSays, seasonOf, weatherOf } from '../worldLife'

const game = (over: Partial<GameState> = {}) =>
  ({ bestStreak: 0, level: 1, lessonsDone: 0, badges: [], streak: 0, ...over }) as GameState

const habits = (over: Record<string, unknown> = {}) => ({ game: game(), hasSaving: false, hasEmergency: false, goalDone: false, ...over })
const ex = (w: ReturnType<typeof computeWorld>, id: string) => w.extras.find((e) => e.id === id)!

describe('misiones del mundo', () => {
  it('cumplir lo que pide deja el objeto listo, pero no aparece hasta reclamarlo', () => {
    const w = computeWorld(0, habits({ game: game({ bestStreak: 9 }) }))
    expect(ex(w, 'garden')).toMatchObject({ ready: true, claimed: false, unlocked: false })
    expect(ex(w, 'fruit')).toMatchObject({ ready: false, cur: 9, goal: 14 })
    expect(w.readyCount).toBe(1)
  })

  it('al reclamar ya no está pendiente y se ve en la escena', () => {
    const w = computeWorld(0, habits({ game: game({ bestStreak: 9 }), claimed: ['garden'] }))
    expect(ex(w, 'garden')).toMatchObject({ ready: false, claimed: true, unlocked: true })
    expect(w.readyCount).toBe(0)
  })

  it('completar una serie deja listo su premio', () => {
    const w = computeWorld(0, habits({ claimed: ['garden', 'fruit'] }))
    expect(ex(w, 'butterflies')).toMatchObject({ ready: false, cur: 2, goal: 3 })
    const all = computeWorld(0, habits({ claimed: ['garden', 'fruit', 'fountain'] }))
    expect(ex(all, 'butterflies')).toMatchObject({ ready: true, cur: 3, goal: 3 })
  })

  it('los raros piden logros difíciles', () => {
    const w = computeWorld(0, habits({ game: game({ bestStreak: 20 }) }))
    expect(ex(w, 'fountain')).toMatchObject({ rare: true, ready: false })
    expect(ex(computeWorld(0, habits({ game: game({ bestStreak: 30 }) })), 'fountain').ready).toBe(true)
  })

  it('la posición elegida se respeta y una inválida vuelve a 0', () => {
    expect(ex(computeWorld(0, habits({ slots: { garden: 2 } })), 'garden').slot).toBe(2)
    expect(ex(computeWorld(0, habits({ slots: { garden: 9 } })), 'garden').slot).toBe(0)
  })
})

describe('vida del mundo', () => {
  it('fechas especiales en hora de Colombia', () => {
    const at = (m: number, d: number) => Date.UTC(2026, m - 1, d, 17)
    expect(seasonOf(at(12, 10))).toBe('navidad')
    expect(seasonOf(at(1, 5))).toBe('navidad')
    expect(seasonOf(at(7, 20))).toBe('julio20')
    expect(seasonOf(at(3, 15))).toBe('quincena')
    expect(seasonOf(at(3, 22))).toBeNull()
  })

  it('el clima nunca es de tormenta y sin datos no asusta', () => {
    expect(weatherOf(20, false)).toBe('sun')
    expect(weatherOf(30, true)).toBe('cloudy')
    expect(weatherOf(70, true)).toBe('sun')
  })

  it('los vecinos llegan según lo que haces', () => {
    expect(neighborsOf({ salesLast14: 0, salesTotal: 0, activeLoans: 0 })).toEqual([])
    expect(neighborsOf({ salesLast14: 2, salesTotal: 12, activeLoans: 1 }).map((n) => n.id)).toEqual(['granizo', 'brownie', 'don-preston'])
  })

  it('el dato del baúl es el mismo todo el día', () => {
    expect(chestTip('2026-11-02')).toBe(chestTip('2026-11-02'))
    expect(chestTip('2026-11-02').length).toBeGreaterThan(10)
  })

  it('Rufo celebra al volver y avisa de lo nuevo sin regañar', () => {
    expect(rufoWorldSays({ daysAway: 5, ready: 0, chestReady: true, streak: 0 })).toMatch(/de nuevo/)
    expect(rufoWorldSays({ daysAway: 0, ready: 2, chestReady: false, streak: 0 })).toMatch(/2 cosas nuevas/)
    expect(rufoWorldSays({ daysAway: 0, ready: 0, chestReady: false, streak: 0 })).not.toMatch(/no |falta|mal/i)
  })
})

describe('baúl y monedas de Rufo (en el teléfono)', () => {
  const mem = new Map<string, string>()
  let g: typeof import('../game')

  beforeEach(async () => {
    mem.clear()
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) })
    vi.stubGlobal('window', { dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {} })
    vi.stubGlobal('Event', class {})
    g = await import('../game')
  })

  it('el baúl se abre una vez al día y suma monedas', () => {
    const r = g.openDailyChest('2026-11-02')
    expect(r).not.toBeNull()
    expect(g.openDailyChest('2026-11-02')).toBeNull()
    expect(JSON.parse(mem.get('myfinance:game')!)).toMatchObject({ chests: 1, coins: r!.coins, chestDay: '2026-11-02' })
  })

  it('cada 7.º baúl es dorado y da el triple', () => {
    expect(g.chestReward('2026-11-02', 5).golden).toBe(false)
    const gold = g.chestReward('2026-11-02', 6)
    expect(gold.golden).toBe(true)
    expect(gold.coins).toBe(g.chestReward('2026-11-02', 5).coins * 3)
  })

  it('reclamar un objeto da XP una sola vez', () => {
    g.claimWorldItem('garden')
    g.claimWorldItem('garden')
    const s = JSON.parse(mem.get('myfinance:game')!)
    expect(s.items).toEqual(['garden'])
    expect(s.claimed.filter((c: string) => c === 'item:garden')).toHaveLength(1)
  })

  it('un techo especial solo se compra con monedas suficientes y una sola vez', () => {
    expect(g.buyRoof('#8e5bd6')).toBe(false)
    mem.set('myfinance:game', JSON.stringify({ lessons: {}, claimed: [], coins: 100 }))
    g.importGame(JSON.parse(mem.get('myfinance:game')!))
    expect(g.buyRoof('#8e5bd6')).toBe(true)
    expect(g.buyRoof('#8e5bd6')).toBe(false)
    expect(JSON.parse(mem.get('myfinance:game')!)).toMatchObject({ coins: 100 - g.ROOF_PRICE, roofs: ['#8e5bd6'], roof: '#8e5bd6' })
  })

  it('los ítems de avatar se compran todo o nada y una sola vez', () => {
    const items = [
      { key: 'hat:crown', price: 150 },
      { key: 'neck:chain', price: 120 },
    ]
    g.importGame({ lessons: {}, claimed: [], coins: 200 })
    expect(g.buyWardrobe(items)).toBe(false)
    expect(g.exportGame()).toMatchObject({ coins: 200, wardrobe: [] })
    g.importGame({ lessons: {}, claimed: [], coins: 300 })
    expect(g.buyWardrobe(items)).toBe(true)
    expect(g.exportGame()).toMatchObject({ coins: 30, wardrobe: ['hat:crown', 'neck:chain'] })
    expect(g.buyWardrobe(items)).toBe(true)
    expect(g.exportGame().coins).toBe(30)
  })

  it('un respaldo no puede colar claves raras en el clóset', () => {
    g.importGame({ lessons: {}, claimed: [], wardrobe: ['hat:cap', '<script>', 5, 'hat:vueltiao'] })
    expect(g.exportGame().wardrobe).toEqual(['hat:cap', 'hat:vueltiao'])
  })

  it('no deja poner un techo que no es gratis ni comprado', () => {
    g.setRoofColor('#8e5bd6')
    expect(JSON.parse(mem.get('myfinance:game') ?? '{}').roof ?? '').toBe('')
    g.setRoofColor('#3f51c9')
    expect(JSON.parse(mem.get('myfinance:game')!).roof).toBe('#3f51c9')
  })

  it('un respaldo con datos raros no rompe nada', () => {
    g.importGame({ lessons: 'x', claimed: [1, 'a'], items: ['garden', 5], coins: -4, roofs: ['no', '#8e5bd6'], slots: { garden: 99 }, chestDay: 'ayer' })
    const s = g.exportGame()
    expect(s).toMatchObject({ claimed: ['a'], items: ['garden'], coins: 0, roofs: ['#8e5bd6'], slots: {}, chestDay: '' })
  })
})
