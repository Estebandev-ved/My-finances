import { ArrowDown, ArrowUp, Bus, GraduationCap, HandCoins, Utensils } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { categoryIcon } from '../categoryIcons'

describe('categoryIcon', () => {
  it('reconoce las categorías de partida', () => {
    expect(categoryIcon('Comida', true)).toBe(Utensils)
    expect(categoryIcon('Transporte', true)).toBe(Bus)
    expect(categoryIcon('U', true)).toBe(GraduationCap)
    expect(categoryIcon('Mesada', false)).toBe(HandCoins)
  })

  it('ignora tildes y mayúsculas', () => {
    expect(categoryIcon('COMIDA RÁPIDA', true)).toBe(Utensils)
  })

  it('usa una flecha si no la reconoce', () => {
    expect(categoryIcon('Xyz', true)).toBe(ArrowDown)
    expect(categoryIcon('Xyz', false)).toBe(ArrowUp)
  })
})
