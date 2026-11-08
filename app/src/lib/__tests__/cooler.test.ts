import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { coolProgress, coolerStats, hourlyValue, lifeHours, lifeLabel, monthlyIncome, newWish, remainingLabel, resistStreak, wishPhase } from '../cooler'
import { addWish, dropWish, keepWish } from '../coolerDb'
import { db, type Wish } from '../db'
import { DEFAULT_INCOME } from '../income'

const HOUR = 3_600_000
const T0 = new Date(2026, 10, 7, 12).getTime()
const income = (typical: number | null, cycle: 'monthly' | 'biweekly' | 'weekly' | 'irregular' = 'monthly') => ({ ...DEFAULT_INCOME, typical, cycle })
const wish = (over: Partial<Wish> = {}): Wish => ({ id: 1, ...newWish('Zapatillas', 300_000, 72, T0), ...over })

describe('horas de vida', () => {
  it('pasa el ingreso a mes según el ciclo', () => {
    expect(monthlyIncome(income(1_600_000))).toBe(1_600_000)
    expect(monthlyIncome(income(800_000, 'biweekly'))).toBe(1_600_000)
    expect(monthlyIncome(income(null))).toBeNull()
    expect(monthlyIncome(income(0))).toBeNull()
  })

  it('1.600.000 al mes son 10.000 por hora', () => {
    expect(hourlyValue(income(1_600_000))).toBe(10_000)
    expect(lifeHours(30_000, income(1_600_000))).toBe(3)
  })

  it('sin dato de ingreso o con precio inválido no inventa horas', () => {
    expect(lifeHours(30_000, income(null))).toBeNull()
    expect(lifeHours(0, income(1_600_000))).toBeNull()
  })

  it('lo dice en palabras', () => {
    expect(lifeLabel(0.1)).toBe('menos de 15 minutos de tu tiempo')
    expect(lifeLabel(0.5)).toBe('unos 30 minutos de tu tiempo')
    expect(lifeLabel(1)).toBe('una hora de tu tiempo')
    expect(lifeLabel(3)).toBe('unas 3 horas de tu tiempo')
    expect(lifeLabel(2.5)).toBe('unas 2,5 horas de tu tiempo')
    expect(lifeLabel(8)).toBe('una jornada completa de trabajo')
    expect(lifeLabel(12)).toBe('1,5 jornadas de trabajo')
    expect(lifeLabel(40)).toBe('5 jornadas de trabajo')
  })
})

describe('enfriamiento', () => {
  it('queda congelado hasta cumplirse el plazo', () => {
    const w = wish()
    expect(w.due - w.createdAt).toBe(72 * HOUR)
    expect(wishPhase(w, T0 + 71 * HOUR)).toBe('cooling')
    expect(wishPhase(w, T0 + 72 * HOUR)).toBe('ready')
    expect(wishPhase(wish({ status: 'dropped' }), T0 + 100 * HOUR)).toBe('closed')
  })

  it('dice cuánto falta', () => {
    expect(remainingLabel(wish(), T0)).toBe('faltan 3 días')
    expect(remainingLabel(wish(), T0 + 19 * HOUR)).toBe('faltan 2 días y 5 horas')
    expect(remainingLabel(wish(), T0 + 48 * HOUR + 10 * HOUR)).toBe('faltan 14 horas')
    expect(remainingLabel(wish(), T0 + 71.5 * HOUR)).toBe('falta menos de una hora')
  })

  it('la barra avanza de 0 a 1', () => {
    expect(coolProgress(wish(), T0)).toBe(0)
    expect(coolProgress(wish(), T0 + 36 * HOUR)).toBe(0.5)
    expect(coolProgress(wish(), T0 + 500 * HOUR)).toBe(1)
  })

  it('limpia el nombre y rechaza una emoción desconocida', () => {
    const w = newWish('  Algo  ', 99_999.6, 48, T0, 'enojado')
    expect(w).toMatchObject({ name: 'Algo', price: 100_000, hours: 48, feeling: undefined, status: 'waiting' })
    expect(newWish('x', 1, 48, T0, 'bored').feeling).toBe('bored')
  })
})

describe('resumen y racha de resistencia', () => {
  it('cuenta lo dejado pasar y lo que no salió', () => {
    const list = [wish({ id: 1 }), wish({ id: 2, status: 'dropped', price: 100_000 }), wish({ id: 3, status: 'dropped', price: 50_000 }), wish({ id: 4, status: 'kept' })]
    const s = coolerStats(list, T0 + 80 * HOUR)
    expect(s).toMatchObject({ ready: 1, waiting: 0, dropped: 2, saved: 150_000 })
    expect(s.rate).toBeCloseTo(2 / 3)
    expect(coolerStats([], T0).rate).toBeNull()
  })

  it('la racha cuenta días seguidos hasta hoy o ayer', () => {
    const day = (n: number) => T0 - n * 24 * HOUR
    expect(resistStreak([day(0), day(1), day(2)], T0)).toBe(3)
    expect(resistStreak([day(1), day(2)], T0)).toBe(2) // hoy aún no: no se rompe
    expect(resistStreak([day(2), day(3)], T0)).toBe(0) // pasó un día entero
    expect(resistStreak([day(0), day(0), day(2)], T0)).toBe(1)
    expect(resistStreak([], T0)).toBe(0)
  })
})

describe('guardar decisiones', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('anotar un antojo no toca cuentas ni crea gasto', async () => {
    const before = (await db.accounts.toArray()).map((a) => a.balance)
    await addWish('Audífonos', 200_000, 72, 'bored', T0)
    expect(await db.transactions.count()).toBe(0)
    expect((await db.accounts.toArray()).map((a) => a.balance)).toEqual(before)
    expect(await db.wishes.count()).toBe(1)
  })

  it('dejarlo pasar aparta el valor en la meta, sin pasarse del objetivo', async () => {
    const gid = (await db.goals.add({ name: 'Viaje', target: 250_000, saved: 100_000, createdAt: T0 })) as number
    const id = (await addWish('Audífonos', 200_000, 48, undefined, T0)) as number
    await dropWish(id, gid, T0 + 50 * HOUR)
    expect((await db.goals.get(gid))!.saved).toBe(250_000)
    expect(await db.wishes.get(id)).toMatchObject({ status: 'dropped', movedToGoal: gid, resolvedAt: T0 + 50 * HOUR })
  })

  it('dejarlo pasar sin meta solo lo marca; decidir dos veces no suma dos veces', async () => {
    const gid = (await db.goals.add({ name: 'Viaje', target: 1_000_000, saved: 0, createdAt: T0 })) as number
    const id = (await addWish('Gorra', 80_000, 48, undefined, T0)) as number
    await dropWish(id, gid)
    await dropWish(id, gid)
    expect((await db.goals.get(gid))!.saved).toBe(80_000)
    const id2 = (await addWish('Otra', 10_000, 48, undefined, T0)) as number
    await dropWish(id2)
    expect((await db.wishes.get(id2))!.movedToGoal).toBeUndefined()
  })

  it('dropWish dice si de verdad lo dejó pasar (así el premio se da una sola vez)', async () => {
    const id = (await addWish('Gorra', 80_000, 48, undefined, T0)) as number
    expect(await dropWish(id)).toBe(true)
    expect(await dropWish(id)).toBe(false)
    expect(await dropWish(9999)).toBe(false)
  })

  it('"sí lo quiero" solo lo registra', async () => {
    const id = (await addWish('Tenis', 300_000, 72, undefined, T0)) as number
    await keepWish(id, T0 + 80 * HOUR)
    expect(await db.wishes.get(id)).toMatchObject({ status: 'kept' })
    expect(await db.transactions.count()).toBe(0)
  })
})
