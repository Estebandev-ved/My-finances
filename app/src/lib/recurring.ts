import { db, type Recurring } from './db'
import { addTx } from './transactions'

export const FREQ_LABEL: Record<Recurring['freq'], string> = {
  weekly: 'Cada semana',
  biweekly: 'Cada 2 semanas',
  monthly: 'Cada mes',
}

/** Siguiente fecha después de `ts`, según la frecuencia (el mes respeta el último día: 31 → 28). */
export function nextAfter(ts: number, freq: Recurring['freq']): number {
  const d = new Date(ts)
  if (freq === 'weekly') d.setDate(d.getDate() + 7)
  else if (freq === 'biweekly') d.setDate(d.getDate() + 14)
  else {
    const day = d.getDate()
    d.setDate(1)
    d.setMonth(d.getMonth() + 1)
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  }
  return d.getTime()
}

/** Primera ejecución a las 9 a. m. del día elegido (formato yyyy-mm-dd). */
export const firstRun = (yyyyMmDd: string) => new Date(`${yyyyMmDd}T09:00:00`).getTime()

const MAX_CATCH_UP = 24
let running: Promise<number> | null = null

/** Anota todo lo que ya tocaba (incluso varias veces si la app estuvo cerrada). Devuelve cuántos movimientos creó. */
export function runRecurring(now = Date.now()): Promise<number> {
  if (running) return running
  running = (async () => {
    let created = 0
    const due = await db.recurring.where('nextRun').belowOrEqual(now).toArray()
    for (const { id } of due) {
      // Cada uno en su propia transacción: si la app se abre dos veces a la vez, no se duplica
      created += await db.transaction('rw', [db.recurring, db.transactions, db.accounts, db.supplies, db.products, db.receipts], async () => {
        const r = await db.recurring.get(id)
        if (!r || !r.active || r.nextRun > now) return 0
        let next = r.nextRun
        let n = 0
        while (next <= now && n < MAX_CATCH_UP) {
          await addTx({ type: r.type, amount: r.amount, category: r.category, accountId: r.accountId, note: `${r.name} (automático)`, date: next, tags: ['automático'] })
          next = nextAfter(next, r.freq)
          n++
        }
        while (next <= now) next = nextAfter(next, r.freq) // si había demasiados atrasados, saltamos al futuro
        await db.recurring.update(id, { nextRun: next })
        return n
      })
    }
    return created
  })().finally(() => {
    running = null
  })
  return running
}
