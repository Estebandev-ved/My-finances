import { db } from './db'
import { newWish } from './cooler'

/** Anota un antojo y lo congela. No toca cuentas ni crea gasto. */
export async function addWish(name: string, price: number, hours: 48 | 72, feeling?: string, now = Date.now()) {
  return db.wishes.add(newWish(name, price, hours, now, feeling) as never)
}

/**
 * Lo dejas pasar. Si eliges una meta, el valor se aparta ahí (una reserva en la app: la plata sigue en tu cuenta).
 * La meta se lee fresca dentro de la transacción y nunca pasa de su objetivo. Devuelve true solo si de verdad lo dejó
 * pasar ahora (así el premio de XP se da una sola vez).
 */
export async function dropWish(id: number, goalId?: number, now = Date.now()): Promise<boolean> {
  return db.transaction('rw', db.wishes, db.goals, async () => {
    const w = await db.wishes.get(id)
    if (!w || w.status !== 'waiting') return false
    let moved: number | undefined
    if (goalId !== undefined) {
      const g = await db.goals.get(goalId)
      if (g) {
        await db.goals.update(g.id, { saved: Math.min(g.target, g.saved + w.price) })
        moved = g.id
      }
    }
    await db.wishes.update(id, { status: 'dropped', resolvedAt: now, movedToGoal: moved })
    return true
  })
}

/** Después de esperar, lo sigues queriendo: queda registrado y decides tú cuándo anotar el gasto. */
export async function keepWish(id: number, now = Date.now()) {
  const w = await db.wishes.get(id)
  if (w && w.status === 'waiting') await db.wishes.update(id, { status: 'kept', resolvedAt: now })
}

export const removeWish = (id: number) => db.wishes.delete(id)
