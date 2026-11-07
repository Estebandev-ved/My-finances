import { describe, expect, it } from 'vitest'
import { analyzeCoach } from '../coach'
import type { Tx } from '../db'
import { DEFAULT_INCOME, type IncomeProfile } from '../income'

// Día 20 de noviembre de 2026: ciclo = mes de calendario (30 días, 20 corridos, 10 por delante)
const NOW = new Date(2026, 10, 20, 15).getTime()
const day = (d: number) => new Date(2026, 10, d, 12).getTime()
let seq = 0
const tx = (type: Tx['type'], amount: number, category: string, d: number): Tx => ({ id: ++seq, type, amount, category, accountId: 1, date: day(d) })

const run = (txs: Tx[], profile: IncomeProfile = DEFAULT_INCOME) => analyzeCoach({ txs, accounts: [], pockets: [], debts: [], businesses: [], now: NOW, profile })

describe('coach', () => {
  it('un gasto único (arriendo) no se multiplica en la proyección', () => {
    const txs = [tx('income', 2_000_000, 'Sueldo', 1), tx('expense', 600_000, 'Arriendo', 1), ...Array.from({ length: 10 }, (_, i) => tx('expense', 10_000, 'Comida', i + 2))]
    const r = run(txs)
    // 600.000 ya pasaron; el resto (100.000 en 20 días) sigue a 5.000 por día: 600.000 + 150.000
    expect(r.spendProjected).toBe(750_000)
    expect(r.balanceProjected).toBe(1_250_000)
  })

  it('si el ingreso aún no llega completo no asusta ni dice que gastas más de lo que entra', () => {
    const txs = [tx('income', 300_000, 'Mesada', 2), ...Array.from({ length: 8 }, (_, i) => tx('expense', 50_000, 'Comida', i + 3))]
    const r = run(txs, { ...DEFAULT_INCOME, typical: 1_000_000 })
    expect(r.savingsRate).toBeNull()
    const ids = r.insights.map((i) => i.id)
    expect(ids).toContain('income-pending')
    expect(ids).not.toContain('save-neg')
  })

  it('abre con un logro y deja un solo aviso fuerte', () => {
    const txs = [tx('income', 1_000_000, 'Sueldo', 1), ...Array.from({ length: 20 }, (_, i) => tx('expense', 75_000, 'Salidas', i + 1))]
    const r = run(txs)
    expect(r.insights[0].tone).toBe('good')
    expect(r.insights.filter((i) => i.tone === 'bad').length).toBeLessThanOrEqual(1)
    expect(r.insights.filter((i) => i.tone === 'good').length).toBeLessThanOrEqual(2)
    expect(JSON.stringify(r.insights)).not.toMatch(/Así no llegas/)
  })

  it('con pocos datos no califica: puntaje neutro y nivel "Empezando"', () => {
    const r = run([tx('expense', 20_000, 'Comida', 19)])
    expect(r.enough).toBe(false)
    expect(r.score).toBe(55)
    expect(r.level).toBe('Empezando')
  })

  it('celebra cuando una categoría bajó frente al ciclo pasado', () => {
    const before = Array.from({ length: 5 }, (_, i) => ({ ...tx('expense', 20_000, 'Domicilios', 1), date: new Date(2026, 9, i + 2, 12).getTime() }))
    const now = Array.from({ length: 3 }, (_, i) => tx('expense', 10_000, 'Domicilios', i + 2))
    const r = run([tx('income', 1_500_000, 'Sueldo', 1), ...before, ...now, ...Array.from({ length: 4 }, (_, i) => tx('expense', 15_000, 'Comida', i + 5))])
    expect(r.insights.map((i) => i.id)).toContain('dropped')
  })
})
