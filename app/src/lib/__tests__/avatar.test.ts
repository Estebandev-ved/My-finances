import { describe, expect, it } from 'vitest'
import { DEFAULT_AVATAR, FACES, HATS, JEWELS, LOGOS, WATCHES, NECKS, PATTERNS, TOPS, TOP_COLORS, onSale, paidItems, type AvatarConfig } from '../avatar'

const cfg = (over: Partial<AvatarConfig> = {}): AvatarConfig => ({ ...DEFAULT_AVATAR, ...over })

describe('avatar: ítems con precio', () => {
  it('el avatar de salida no cuesta nada', () => {
    expect(paidItems(DEFAULT_AVATAR)).toEqual([])
  })

  it('lo gratis no cuesta y lo especial sí, con su clave', () => {
    expect(paidItems(cfg({ hat: 'cap', face: 'freckles' }))).toEqual([])
    const p = paidItems(cfg({ hat: 'crown', neck: 'chain', face: 'beard', hair: 7, hairColor: 8 }))
    expect(p.map((i) => i.key)).toEqual(['hat:crown', 'face:beard', 'neck:chain', 'hair:7', 'hairColor:8'])
    expect(p.find((i) => i.key === 'hat:crown')?.price).toBe(150)
  })

  it('cada ítem tiene id único y la corona y la cadena son lo más caro', () => {
    for (const list of [HATS, FACES, NECKS, TOPS, LOGOS, PATTERNS, JEWELS, WATCHES]) expect(new Set(list.map((i) => i.id)).size).toBe(list.length)
    expect(Math.max(...HATS.map((h) => h.price))).toBe(150)
    expect(Math.max(...NECKS.map((n) => n.price))).toBe(120)
  })

  it('la ropa se cobra y el color es gratis', () => {
    expect(paidItems(cfg({ top: 'tee', topColor: 3 }))).toEqual([])
    expect(paidItems(cfg({ top: 'blazer' })).map((i) => [i.key, i.price])).toEqual([['top:blazer', 90]])
    expect(TOP_COLORS).toHaveLength(9)
  })

  it('las marcas y fondos de marca se cobran', () => {
    expect(paidItems(cfg({ logo: 'nayki', pattern: 'stars' })).map((i) => i.key)).toEqual(['logo:nayki', 'pattern:stars'])
  })

  it('la edición limitada se acaba en su fecha (hora de Colombia)', () => {
    const guchi = LOGOS.find((l) => l.id === 'guchi')!
    expect(onSale(guchi, Date.parse('2027-01-06T20:00:00-05:00'))).toBe(true)
    expect(onSale(guchi, Date.parse('2027-01-07T00:30:00-05:00'))).toBe(false)
    expect(onSale(LOGOS[1], Date.parse('2030-01-01T00:00:00-05:00'))).toBe(true)
  })

  it('joyas y relojes se cobran, con el reloj más caro como edición limitada', () => {
    expect(paidItems(cfg({ jewel: 'diamond', watch: 'rolax' })).map((i) => [i.key, i.price])).toEqual([
      ['jewel:diamond', 90],
      ['watch:rolax', 150],
    ])
    expect(WATCHES.find((w) => w.id === 'patok')?.until).toBe('2027-01-06')
  })

  it('ids de pago caben en la clave que guarda el juego (ranura:id de 1 a 12 letras o números)', () => {
    const all = [HATS, FACES, NECKS, TOPS, LOGOS, PATTERNS, JEWELS, WATCHES].flat()
    for (const it of all) expect(it.id).toMatch(/^[a-z0-9]{1,12}$/)
  })
})
