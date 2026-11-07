const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export const formatCop = (n: number) => cop.format(Math.round(n))

export const formatSigned = (n: number, sign: '+' | '−') => `${sign}${cop.format(Math.abs(Math.round(n)))}`

const dayFmt = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })

export const formatLongDate = (d: Date) => {
  const s = dayFmt.format(d)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function relativeDay(ts: number, now = Date.now()) {
  const days = Math.floor((startOfDay(now) - startOfDay(ts)) / 86_400_000)
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Ayer'
  if (days < 7) return `Hace ${days} días`
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(ts)
}

export const startOfDay = (ts: number) => {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
