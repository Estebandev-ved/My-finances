const DAY = 86_400_000
/** Colombia no cambia de hora: UTC−5 todo el año. */
const BOGOTA_OFFSET = 5 * 3_600_000

/**
 * La hora del día (0–23, hora de Colombia) en que la persona suele anotar: la más frecuente de los últimos 30 días.
 * Con menos de 5 movimientos no se sabe todavía (null). En empate gana la hora más reciente.
 */
export function usualHour(txs: { date: number }[], now = Date.now()): number | null {
  const recent = txs.filter((t) => t.date <= now && t.date > now - 30 * DAY).sort((a, z) => z.date - a.date)
  if (recent.length < 5) return null
  const count = new Map<number, number>()
  for (const t of recent) {
    const h = new Date(t.date - BOGOTA_OFFSET).getUTCHours()
    count.set(h, (count.get(h) ?? 0) + 1)
  }
  let best: number | null = null
  for (const t of recent) {
    const h = new Date(t.date - BOGOTA_OFFSET).getUTCHours()
    if (best === null || (count.get(h) ?? 0) > (count.get(best) ?? 0)) best = h
  }
  return best
}
