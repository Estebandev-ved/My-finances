import { describe, expect, it } from 'vitest'
import type { Account, Loan, Pocket } from '../db'
import { summarizeMoney } from '../money'

const acc = (p: Partial<Account> & { id: number }): Account => ({ name: `c${p.id}`, kind: 'bank', currency: 'COP', balance: 0, rateToCop: 1, ...p })
const pocket = (p: Partial<Pocket> & { id: number }): Pocket => ({ name: `b${p.id}`, kind: 'save', saved: 0, ...p }) as Pocket
const loan = (amount: number): Loan => ({ id: 1, person: 'Ana', concept: 'x', amount, monthlyRate: 0, nextDue: 0 }) as Loan

describe('summarizeMoney', () => {
  it('suma cuentas y lo prestado en el patrimonio', () => {
    const s = summarizeMoney([acc({ id: 1, balance: 100_000 }), acc({ id: 2, balance: 50_000 })], [], [loan(30_000)])
    expect(s.total).toBe(180_000)
    expect(s.invested).toBe(30_000)
  })

  it('los bolsillos apartan pero no suman al patrimonio', () => {
    const s = summarizeMoney([acc({ id: 1, balance: 200_000 })], [pocket({ id: 1, accountId: 1, saved: 80_000 })], [])
    expect(s.total).toBe(200_000)
    expect(s.reserved).toBe(80_000)
    expect(s.free).toBe(120_000)
    expect(s.perAccount.get(1)).toEqual({ value: 200_000, reserved: 80_000, free: 120_000 })
  })

  it('separa la plata del negocio y la cripto', () => {
    const s = summarizeMoney(
      [acc({ id: 1, balance: 100_000 }), acc({ id: 2, balance: 70_000, owner: 'business' }), acc({ id: 3, kind: 'crypto', currency: 'USDT', balance: 10, rateToCop: 4_000 })],
      [],
      [],
    )
    expect(s.business).toBe(70_000)
    expect(s.invested).toBe(40_000)
    expect(s.free).toBe(100_000)
    expect(s.total).toBe(210_000)
  })

  it('un bolsillo sin cuenta (o con cuenta borrada) cuenta como sin asignar', () => {
    const s = summarizeMoney([acc({ id: 1, balance: 100_000 })], [pocket({ id: 1, saved: 10_000 }), pocket({ id: 2, accountId: 99, saved: 5_000 })], [])
    expect(s.unassigned).toBe(15_000)
    expect(s.free).toBe(85_000)
  })

  it('avisa si se apartó más de lo que hay', () => {
    const s = summarizeMoney([acc({ id: 1, balance: 10_000 })], [pocket({ id: 1, accountId: 1, saved: 25_000 })], [])
    expect(s.overReserved).toBe(true)
    expect(s.perAccount.get(1)?.free).toBe(-15_000)
  })

  it('los bolsillos de gasto no apartan plata', () => {
    const s = summarizeMoney([acc({ id: 1, balance: 50_000 })], [pocket({ id: 1, kind: 'spend', limit: 20_000, saved: 99 })], [])
    expect(s.reserved).toBe(0)
  })
})
