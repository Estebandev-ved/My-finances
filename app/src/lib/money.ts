import { isCrypto } from './accounts'
import { db, toCop, type Account, type Loan, type Pocket, type Transfer } from './db'
import { recordTransferAdded } from './ledger'

/**
 * Orden del dinero, en tres capas que nunca se mezclan:
 *   1. Cuentas: DÓNDE está la plata (banco, billetera, efectivo, cripto).
 *   2. Dueño de la cuenta: personal o del negocio.
 *   3. Bolsillos de ahorro: PARA QUÉ está apartada una parte de una cuenta.
 * El patrimonio es la suma de las cuentas (más lo prestado). Los bolsillos no suman: solo reparten.
 */

export type Owner = 'personal' | 'business'

/** Las cuentas de antes de existir "dueño" son personales. */
export const ownerOf = (a: Pick<Account, 'owner'>): Owner => a.owner ?? 'personal'

export interface AccountMoney {
  /** Valor de la cuenta en COP */
  value: number
  /** Lo apartado en bolsillos que viven en esta cuenta */
  reserved: number
  /** Lo que queda libre (puede ser negativo si se apartó más de lo que hay) */
  free: number
}

export interface MoneySummary {
  /** Todo lo que tienes: cuentas + prestado */
  total: number
  /** Plata personal que puedes gastar ya, después de lo apartado */
  free: number
  /** Apartado en bolsillos de ahorro (de cuentas personales o sin cuenta asignada) */
  reserved: number
  /** Cuentas del negocio, completas */
  business: number
  /** Cripto personal y plata prestada */
  invested: number
  /** Apartado en bolsillos que aún no dicen en qué cuenta está */
  unassigned: number
  /** Algún bolsillo tiene más apartado de lo que hay en su cuenta */
  overReserved: boolean
  perAccount: Map<number, AccountMoney>
}

export function summarizeMoney(accounts: Account[], pockets: Pocket[], loans: Loan[]): MoneySummary {
  const ids = new Set(accounts.map((a) => a.id))
  const savePockets = pockets.filter((p) => p.kind === 'save')
  const perAccount = new Map<number, AccountMoney>()
  for (const a of accounts) {
    const reserved = savePockets.filter((p) => p.accountId === a.id).reduce((s, p) => s + (p.saved ?? 0), 0)
    perAccount.set(a.id, { value: toCop(a), reserved, free: toCop(a) - reserved })
  }

  // Un bolsillo que apunta a una cuenta borrada cuenta como "sin asignar"
  const loose = savePockets.filter((p) => p.accountId === undefined || !ids.has(p.accountId))
  const unassigned = loose.reduce((s, p) => s + (p.saved ?? 0), 0)

  const personal = accounts.filter((a) => ownerOf(a) === 'personal')
  const liquid = personal.filter((a) => !isCrypto(a)).reduce((s, a) => s + toCop(a), 0)
  const reservedPersonal = personal.reduce((s, a) => s + (perAccount.get(a.id)?.reserved ?? 0), 0) + unassigned
  const business = accounts.filter((a) => ownerOf(a) === 'business').reduce((s, a) => s + toCop(a), 0)
  const invested = personal.filter(isCrypto).reduce((s, a) => s + toCop(a), 0) + loans.reduce((s, l) => s + l.amount, 0)

  return {
    total: liquid + business + invested,
    free: liquid - reservedPersonal,
    reserved: reservedPersonal,
    business,
    invested,
    unassigned,
    overReserved: [...perAccount.values()].some((m) => m.free < -0.5) || liquid - reservedPersonal < -0.5,
    perAccount,
  }
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6

/**
 * Mueve plata de una cuenta a otra (monto en COP). Es todo o nada y no cuenta como ingreso ni gasto.
 * Lanza un Error con mensaje claro si no se puede.
 */
export async function transferMoney(fromId: number, toId: number, amountCop: number, note?: string) {
  if (fromId === toId) throw new Error('Elige dos cuentas distintas.')
  if (!(amountCop > 0)) throw new Error('Escribe cuánto quieres mover.')
  let saved: Transfer | undefined
  await db.transaction('rw', [db.accounts, db.transfers], async () => {
    const [from, to] = await Promise.all([db.accounts.get(fromId), db.accounts.get(toId)])
    if (!from || !to) throw new Error('No encontré una de las cuentas.')
    if (amountCop > toCop(from) + 0.5) throw new Error(`En ${from.name} no hay tanto: tiene ${Math.floor(toCop(from)).toLocaleString('es-CO')} pesos.`)
    await db.accounts.update(from.id, { balance: round6(from.balance - amountCop / from.rateToCop) })
    await db.accounts.update(to.id, { balance: round6(to.balance + amountCop / to.rateToCop) })
    const rec = { date: Date.now(), fromId, toId, amount: amountCop, note: note?.trim() || undefined }
    const id = (await db.transfers.add(rec as never)) as number
    saved = { id, ...rec }
  })
  if (saved) void recordTransferAdded(saved)
}
