import { Bitcoin, Landmark, Smartphone, Wallet, type LucideIcon } from 'lucide-react'
import { db, type Account, type Tx } from './db'

export const isCrypto = (a: Pick<Account, 'kind'>) => a.kind === 'binance' || a.kind === 'crypto'
export const isCash = (a: Pick<Account, 'kind'>) => a.kind === 'cash'

export type NewKind = 'bank' | 'wallet' | 'crypto' | 'cash'

export const KINDS: { id: NewKind; label: string; hint: string }[] = [
  { id: 'bank', label: 'Banco', hint: 'Cuenta de ahorros o corriente' },
  { id: 'wallet', label: 'Billetera virtual', hint: 'Nequi, Daviplata, RappiPay…' },
  { id: 'crypto', label: 'Cripto', hint: 'Binance, Bitso, Trust Wallet…' },
  { id: 'cash', label: 'Efectivo', hint: 'Plata en la mano' },
]

export const kindIcon = (a: Pick<Account, 'kind'>): LucideIcon => (isCrypto(a) ? Bitcoin : a.kind === 'cash' ? Wallet : a.kind === 'wallet' ? Smartphone : Landmark)

export const kindLabel = (a: Pick<Account, 'kind' | 'currency'>) => (isCrypto(a) ? 'Cripto' : a.kind === 'cash' ? 'Efectivo' : a.kind === 'wallet' ? 'Billetera virtual' : 'Banco')

/** Los bancos y billeteras más comunes en Colombia, para elegir con un toque. */
export const ACCOUNT_PRESETS: { name: string; kind: NewKind }[] = [
  { name: 'Nu', kind: 'bank' },
  { name: 'Bancolombia', kind: 'bank' },
  { name: 'Davivienda', kind: 'bank' },
  { name: 'Banco de Bogotá', kind: 'bank' },
  { name: 'BBVA', kind: 'bank' },
  { name: 'Nequi', kind: 'wallet' },
  { name: 'Daviplata', kind: 'wallet' },
  { name: 'Efectivo', kind: 'cash' },
  { name: 'Binance', kind: 'crypto' },
]

export type NewAccount = { name: string; kind: NewKind; balance?: number; usdtRate?: number }

export const toAccount = (a: NewAccount): Omit<Account, 'id'> => ({
  name: a.name.trim(),
  kind: a.kind,
  currency: a.kind === 'crypto' ? 'USDT' : 'COP',
  balance: a.balance ?? 0,
  rateToCop: a.kind === 'crypto' ? (a.usdtRate ?? 4000) : 1,
})

/** Cuenta sugerida: los ingresos llegan a un banco o billetera; los gastos y ventas salen de efectivo. */
export function defaultAccountFor(accounts: Account[], type: Tx['type'] | 'income' | 'expense') {
  const pick = (f: (a: Account) => boolean) => accounts.find(f)
  return (type === 'income' ? pick((a) => !isCash(a) && !isCrypto(a)) : pick(isCash)) ?? accounts[0]
}

/** ¿Se puede borrar? Solo si no tiene movimientos ni plata. */
export async function canDeleteAccount(a: Account) {
  const used = await db.transactions.where('accountId').equals(a.id).count()
  return used === 0 && a.balance === 0
}
