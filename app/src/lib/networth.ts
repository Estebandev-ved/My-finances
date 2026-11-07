import { db, type Snapshot } from './db'

export const DEBT_KINDS = { card: 'Tarjeta de crédito', loan: 'Préstamo o crédito', other: 'Otra deuda' } as const

const dayKey = (ts: number) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Guarda (o actualiza) la foto de hoy. Una por día: la última cifra del día es la que queda. */
export async function saveSnapshot(s: Omit<Snapshot, 'day' | 'at'>) {
  const now = Date.now()
  const day = dayKey(now)
  const prev = await db.snapshots.get(day)
  if (prev && prev.net === s.net && prev.cash === s.cash && prev.things === s.things && prev.debts === s.debts) return
  await db.snapshots.put({ ...s, day, at: now })
}
