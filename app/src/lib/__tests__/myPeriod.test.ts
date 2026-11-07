import { describe, expect, it } from 'vitest'
import type { Tx } from '../db'
import { DEFAULT_INCOME, type IncomeProfile } from '../income'
import { personalFilter, summarizePeriod } from '../myPeriod'

const NOW = new Date(2026, 10, 10, 12).getTime()
const day = (d: number) => new Date(2026, 10, d, 12).getTime()
let n = 0
const tx = (type: Tx['type'], amount: number, d: number, extra: Partial<Tx> = {}): Tx => ({ id: ++n, type, amount, category: 'Otro', accountId: 1, date: day(d), ...extra })

const accounts = [
  { id: 1, owner: 'personal' as const },
  { id: 2, owner: 'business' as const },
]
const businesses = [{ name: 'Granizados' }]

describe('mi mes: personal y negocio por separado', () => {
  it('separa lo personal de lo del negocio (cuenta, categoría y ventas)', () => {
    const isPersonal = personalFilter(accounts, businesses)
    expect(isPersonal(tx('expense', 10, 2))).toBe(true)
    expect(isPersonal(tx('expense', 10, 2, { accountId: 2 }))).toBe(false)
    expect(isPersonal(tx('income', 10, 2, { category: 'Granizados' }))).toBe(false)
    expect(isPersonal(tx('expense', 10, 2, { category: 'Insumos granizados' }))).toBe(false)
    expect(isPersonal(tx('sale', 10, 2))).toBe(false)
  })

  it('suma lo personal y deja el negocio aparte', () => {
    const txs = [tx('income', 1_000_000, 2), tx('expense', 200_000, 3), tx('sale', 300_000, 4), tx('expense', 100_000, 5, { accountId: 2 }), tx('expense', 50_000, 6, { oneOff: true })]
    const p = summarizePeriod(txs, accounts, businesses, DEFAULT_INCOME, NOW)
    expect(p.income).toBe(1_000_000)
    expect(p.incomeCount).toBe(1)
    expect(p.expense).toBe(250_000)
    expect(p.oneOffExpense).toBe(50_000)
    expect(p.business).toEqual({ income: 300_000, expense: 100_000, count: 2 })
    expect(p.word).toBe('mes')
    expect(p.rangeLabel).toBeNull() // sin fecha de pago es el mes de calendario
  })

  it('el usuario elige cómo contar: mes, quincena (1–15 y 16–fin) o de pago a pago', () => {
    // Le pagan el 15 de cada mes; los gastos van del 3 al 20
    const pays: IncomeProfile = { ...DEFAULT_INCOME, chosen: true, cycle: 'monthly', payDays: [15] }
    const txs = [tx('expense', 10_000, 3), tx('expense', 20_000, 12), tx('expense', 40_000, 16)]
    const at = (d: number, view: IncomeProfile['view']) => summarizePeriod(txs, accounts, businesses, { ...pays, view }, new Date(2026, 10, d, 12).getTime())
    // De pago a pago: el 20 de nov cuenta desde el 15
    expect(at(20, 'pay').expense).toBe(40_000)
    // Quincena: el 10 de nov cuenta del 1 al 10; el 20 cuenta desde el 16
    expect(at(10, 'half').expense).toBe(10_000)
    expect(at(14, 'half').expense).toBe(30_000)
    expect(at(20, 'half').expense).toBe(40_000)
    expect(at(14, 'half').rangeLabel).toMatch(/^Del 1 .*nov al 15 .*nov$/)
    // Mes: todo el mes de calendario, sin rango
    expect(at(20, 'month').expense).toBe(70_000)
    expect(at(20, 'month').rangeLabel).toBeNull()
  })

  it('con fecha de pago muestra el rango del ciclo', () => {
    const monthly: IncomeProfile = { ...DEFAULT_INCOME, chosen: true, cycle: 'monthly', payDays: [16] }
    expect(summarizePeriod([], accounts, businesses, monthly, NOW).rangeLabel).toMatch(/^Del /)
  })

  it('sigue el ciclo de pago: con quincena solo cuenta desde la última fecha de pago', () => {
    const quincena: IncomeProfile = { ...DEFAULT_INCOME, chosen: true, cycle: 'biweekly', payDays: [1, 16] }
    const txs = [tx('expense', 80_000, 3), tx('expense', 20_000, 5)]
    expect(summarizePeriod(txs, accounts, businesses, quincena, NOW).expense).toBe(100_000)
    const later = new Date(2026, 10, 20, 12).getTime()
    expect(summarizePeriod(txs, accounts, businesses, quincena, later).expense).toBe(0)
    expect(summarizePeriod(txs, accounts, businesses, quincena, later).word).toBe('quincena')
  })
})
