import { FEELINGS } from './cooler'
import type { Tx } from './db'

/**
 * Radar de gastos emocionales: con los gastos donde la persona anotó cómo se sentía, busca patrones simples
 * (qué emoción pesa más, qué día se repite, en cuál gasta más de lo normal). Puro y sin juicio: solo describe.
 */

export const RADAR_DAYS = 30
/** Mínimo de gastos con emoción para decir algo (con menos serían casualidades). */
export const RADAR_MIN = 5

const WEEKDAYS = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados']

/** Día de la semana (0 = domingo) en hora de Colombia. */
const weekdayOf = (ms: number) => new Date(ms - 5 * 3_600_000).getUTCDay()

export interface MoodRow {
  id: string
  label: string
  emoji: string
  count: number
  amount: number
  /** Parte de los gastos con emoción, de 0 a 1 */
  share: number
}

export interface MoodRadar {
  /** Gastos del periodo que tienen emoción anotada */
  tagged: number
  /** Gastos del periodo en total */
  total: number
  enough: boolean
  rows: MoodRow[]
  insights: string[]
}

const ADVICE: Record<string, string> = {
  stressed: 'Antes de pagar, respira un minuto o manda el antojo al Enfriador.',
  happy: 'Celebrar está bien. Si "me lo merezco" se repite mucho, ponle un tope a la celebración.',
  bored: 'Cuando es aburrimiento, ayuda cambiar de plan antes de abrir la app de compras.',
  anxious: 'La ansiedad pide alivio rápido. Prueba esperar 24 horas antes de comprar.',
  pressured: 'Comprar por presión de otros casi nunca se disfruta. Está bien decir "ahora no".',
}

const pct = (n: number) => `${Math.round(n * 100)} %`

export function moodRadar(txs: Tx[], now: number, days = RADAR_DAYS): MoodRadar {
  const since = now - days * 86_400_000
  const expenses = txs.filter((t) => t.type === 'expense' && t.date >= since && t.date <= now)
  const tagged = expenses.filter((t) => t.mood && FEELINGS.some((f) => f.id === t.mood))
  const empty: MoodRadar = { tagged: tagged.length, total: expenses.length, enough: false, rows: [], insights: [] }
  if (tagged.length < RADAR_MIN) return empty

  const rows: MoodRow[] = FEELINGS.map((f) => {
    const mine = tagged.filter((t) => t.mood === f.id)
    return { id: f.id, label: f.label, emoji: f.emoji, count: mine.length, amount: mine.reduce((s, t) => s + t.amount, 0), share: mine.length / tagged.length }
  })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count)

  const insights: string[] = []
  const top = rows[0]
  // 1) La emoción que más se repite (solo si pesa de verdad)
  if (top.share >= 0.3) {
    insights.push(`El ${pct(top.share)} de los gastos que anotaste fue estando ${top.label.toLowerCase()}. ${ADVICE[top.id] ?? ''}`.trim())
  }

  // 2) Un día de la semana que se repite dentro de esa emoción
  const topTxs = tagged.filter((t) => t.mood === top.id)
  if (topTxs.length >= 3) {
    const perDay = new Map<number, number>()
    for (const t of topTxs) perDay.set(weekdayOf(t.date), (perDay.get(weekdayOf(t.date)) ?? 0) + 1)
    const [day, n] = [...perDay].sort((a, b) => b[1] - a[1])[0]
    if (n >= 2 && n / topTxs.length >= 0.4) {
      insights.push(`Se repite: el ${pct(n / topTxs.length)} de tus gastos estando ${top.label.toLowerCase()} fueron los ${WEEKDAYS[day]}. Ya sabes cuándo tener a mano el Enfriador.`)
    }
  }

  // 3) Una emoción en la que el gasto promedio sube
  const avgAll = tagged.reduce((s, t) => s + t.amount, 0) / tagged.length
  const heavy = rows
    .filter((r) => r.count >= 3)
    .map((r) => ({ r, ratio: r.amount / r.count / avgAll }))
    .sort((a, b) => b.ratio - a.ratio)[0]
  if (heavy && heavy.ratio >= 1.5) {
    insights.push(`Cuando estás ${heavy.r.label.toLowerCase()}, cada gasto te sale más o menos ${String(Math.round(heavy.ratio * 10) / 10).replace('.', ',')} veces más caro que el promedio.`)
  }

  if (insights.length === 0) insights.push('Por ahora tus emociones y tus gastos van parejos, sin un patrón claro. Sigue anotando y el radar afina.')
  return { tagged: tagged.length, total: expenses.length, enough: true, rows, insights }
}
