import type { Wish } from './db'
import type { IncomeProfile } from './income'

/**
 * Enfriador de compras: un antojo se anota, se congela 48 o 72 horas y después se decide con calma.
 * Todo lo de este archivo es puro (sin base de datos): la parte que guarda está en coolerDb.ts.
 * La app nunca mueve plata real: "dejarlo pasar" solo aparta el valor en una meta (que es una reserva mental).
 */

const HOUR = 3_600_000

export const COOL_OPTIONS: { hours: 48 | 72; label: string; hint: string }[] = [
  { hours: 48, label: '48 horas', hint: 'Dos días' },
  { hours: 72, label: '72 horas', hint: 'Tres días (la más efectiva)' },
]

/** Cómo te sentías al querer comprarlo. Sin juicio: solo ayuda a ver patrones. */
export const FEELINGS: { id: string; label: string; emoji: string }[] = [
  { id: 'stressed', label: 'Estresado', emoji: '😖' },
  { id: 'happy', label: 'Celebrando', emoji: '🥳' },
  { id: 'bored', label: 'Aburrido', emoji: '🥱' },
  { id: 'anxious', label: 'Ansioso', emoji: '😰' },
  { id: 'pressured', label: 'Presionado', emoji: '😬' },
]

/** Desde este monto (COP), al anotar un gasto se ofrece mandarlo al Enfriador. */
export const COOL_FROM = 50_000

export const feelingEmoji = (id?: string) => FEELINGS.find((f) => f.id === id)?.emoji

export const feelingLabel = (id?: string) => FEELINGS.find((f) => f.id === id)?.label

/** Una jornada de trabajo o estudio, para traducir días. */
const WORKDAY_HOURS = 8
/** Horas de trabajo o estudio en un mes (20 días de 8 horas): aproximado a propósito. */
const MONTH_HOURS = 160

/** Cuánto te entra al mes, aproximado, según lo que contaste en "Mi ingreso". null si no hay dato. */
export function monthlyIncome(p: IncomeProfile): number | null {
  if (!p.typical || p.typical <= 0) return null
  const perMonth = p.cycle === 'biweekly' ? 2 : p.cycle === 'weekly' ? 52 / 12 : 1
  return Math.round(p.typical * perMonth)
}

/** Cuánto vale una hora de tu tiempo (COP), o null si no se sabe cuánto te entra. */
export function hourlyValue(p: IncomeProfile): number | null {
  const m = monthlyIncome(p)
  return m ? m / MONTH_HOURS : null
}

/** Horas de tu tiempo que cuesta un precio, o null sin dato de ingreso. */
export function lifeHours(price: number, p: IncomeProfile): number | null {
  const rate = hourlyValue(p)
  return rate && price > 0 ? price / rate : null
}

/** "unos 40 minutos", "unas 3 horas", "1 día y medio de trabajo". */
export function lifeLabel(hours: number): string {
  if (hours < 0.25) return 'menos de 15 minutos de tu tiempo'
  if (hours < 1) return `unos ${Math.round((hours * 60) / 5) * 5} minutos de tu tiempo`
  if (hours < WORKDAY_HOURS) {
    const h = Math.round(hours * 2) / 2
    return h === 1 ? 'una hora de tu tiempo' : `unas ${String(h).replace('.', ',')} horas de tu tiempo`
  }
  const days = Math.round((hours / WORKDAY_HOURS) * 2) / 2
  if (days === 1) return 'una jornada completa de trabajo'
  return `${String(days).replace('.', ',')} jornadas de trabajo`
}

export type WishPhase = 'cooling' | 'ready' | 'closed'

/** cooling = congelado, ready = ya pasó el plazo y falta decidir, closed = ya lo decidiste. */
export function wishPhase(w: Wish, now: number): WishPhase {
  if (w.status !== 'waiting') return 'closed'
  return now >= w.due ? 'ready' : 'cooling'
}

/** "faltan 2 días y 5 horas", "falta 1 hora", "menos de una hora". */
export function remainingLabel(w: Wish, now: number): string {
  const ms = Math.max(0, w.due - now)
  const hours = Math.ceil(ms / HOUR)
  if (hours <= 1) return 'falta menos de una hora'
  if (hours < 24) return `faltan ${hours} horas`
  const d = Math.floor(hours / 24)
  const h = hours % 24
  const days = `${d} ${d === 1 ? 'día' : 'días'}`
  return h ? `faltan ${days} y ${h} ${h === 1 ? 'hora' : 'horas'}` : `faltan ${days}`
}

/** Avance del enfriamiento de 0 a 1 (para la barra). */
export function coolProgress(w: Wish, now: number): number {
  const total = w.due - w.createdAt
  return total > 0 ? Math.min(1, Math.max(0, (now - w.createdAt) / total)) : 1
}

export function newWish(name: string, price: number, hours: 48 | 72, now: number, feeling?: string): Omit<Wish, 'id'> {
  return {
    name: name.trim().slice(0, 60),
    price: Math.round(price),
    createdAt: now,
    due: now + hours * HOUR,
    hours,
    feeling: feeling && FEELINGS.some((f) => f.id === feeling) ? feeling : undefined,
    status: 'waiting',
  }
}

export interface CoolerStats {
  waiting: number
  ready: number
  /** Antojos que dejaste pasar */
  dropped: number
  /** Plata que no salió por dejarlos pasar */
  saved: number
  /** Los dejaste pasar de verdad: dejados / (dejados + los que siguió queriendo) */
  rate: number | null
}

export function coolerStats(wishes: Wish[], now: number): CoolerStats {
  const dropped = wishes.filter((w) => w.status === 'dropped')
  const kept = wishes.filter((w) => w.status === 'kept')
  const decided = dropped.length + kept.length
  return {
    waiting: wishes.filter((w) => wishPhase(w, now) === 'cooling').length,
    ready: wishes.filter((w) => wishPhase(w, now) === 'ready').length,
    dropped: dropped.length,
    saved: dropped.reduce((s, w) => s + w.price, 0),
    rate: decided ? dropped.length / decided : null,
  }
}

/**
 * Racha de resistencia: días seguidos (hasta hoy o ayer) en los que dejaste pasar al menos un antojo.
 * `days` son las fechas ISO locales (AAAA-MM-DD) de cada antojo dejado pasar.
 */
export function resistStreak(droppedAt: number[], now: number): number {
  const key = (t: number) => {
    const d = new Date(t)
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  }
  const days = new Set(droppedAt.map(key))
  const cursor = new Date(now)
  if (!days.has(key(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1)
  let n = 0
  while (days.has(key(cursor.getTime()))) {
    n++
    cursor.setDate(cursor.getDate() - 1)
  }
  return n
}
