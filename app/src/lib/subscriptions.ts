import type { Tx } from './db'

const DAY = 86_400_000

export interface Recurring {
  name: string
  /** Lo que cuesta cada vez (mediana) */
  amount: number
  count: number
  last: number
  /** Cuándo toca la próxima, si sigue vigente */
  next: number
  yearly: number
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[0-9#*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const median = (l: number[]) => {
  const s = [...l].sort((a, z) => a - z)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/**
 * Busca gastos que se repiten cada mes con un valor casi igual (Netflix, Spotify, el gimnasio…).
 * Agrupa por la nota del movimiento (o la categoría si no hay nota) y exige 2+ cobros espaciados ~un mes.
 */
export function detectRecurring(txs: Tx[], now = Date.now()): Recurring[] {
  const groups = new Map<string, { label: string; list: Tx[] }>()
  for (const t of txs) {
    if (t.type !== 'expense' || t.date > now || t.date < now - 200 * DAY) continue
    const label = (t.note?.trim() || '').slice(0, 30)
    if (!label) continue
    const key = norm(label)
    if (key.length < 3) continue
    const g = groups.get(key) ?? { label, list: [] }
    g.list.push(t)
    groups.set(key, g)
  }

  const found: Recurring[] = []
  for (const { label, list } of groups.values()) {
    if (list.length < 2) continue
    const sorted = [...list].sort((a, z) => a.date - z.date)
    const amount = median(sorted.map((t) => t.amount))
    // Valor casi igual en todos los cobros
    if (sorted.some((t) => Math.abs(t.amount - amount) > amount * 0.1)) continue
    const gaps = sorted.slice(1).map((t, i) => (t.date - sorted[i].date) / DAY)
    const gap = median(gaps)
    if (gap < 25 || gap > 35 || gaps.some((g) => g < 20 || g > 42)) continue
    const last = sorted[sorted.length - 1].date
    // Si ya pasó mucho más de un ciclo, se asume cancelada
    if (now - last > 50 * DAY) continue
    found.push({ name: label, amount: Math.round(amount), count: sorted.length, last, next: last + Math.round(gap) * DAY, yearly: Math.round(amount * 12) })
  }
  return found.sort((a, z) => z.amount - a.amount)
}
