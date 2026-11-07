import type { Goal } from './db'

/**
 * Asistente de metas (reglas locales, sin IA): según de qué trata cada meta da un consejo corto y, cuando te llega
 * plata, sugiere cuánto apartar poco a poco. Es educación financiera, no asesoría de inversión.
 */

const DAY = 86_400_000

export type GoalTopic = 'tecnologia' | 'gustos' | 'inversion' | 'viaje' | 'estudio' | 'hogar' | 'emergencia' | 'otro'

export const TOPICS: { id: GoalTopic; label: string; tip: string }[] = [
  { id: 'tecnologia', label: 'Tecnología', tip: 'Compara el precio en 2 o 3 tiendas y espera fechas de descuento (Black Friday, Cyber Lunes). Con el link guardado te llevo directo cuando llegues.' },
  { id: 'gustos', label: 'Un gusto', tip: 'Date el gusto sin culpa: aparta primero y compra cuando llegues a la meta, sin deudas ni cuotas caras.' },
  { id: 'inversion', label: 'Inversión', tip: 'Primero tu colchón de emergencia; invierte solo lo que no vayas a necesitar pronto. Esto es educación, no asesoría de inversión.' },
  { id: 'viaje', label: 'Viaje', tip: 'Reserva con tiempo: los pasajes y hoteles suelen subir cerca de la fecha. Aparta primero para el transporte.' },
  { id: 'estudio', label: 'Estudio', tip: 'Antes de ahorrar todo, pregunta por becas, descuentos por pago anticipado o cuotas sin interés.' },
  { id: 'hogar', label: 'Hogar o moto/carro', tip: 'Cotiza antes y evita pagar con crédito caro: entre más cuota inicial apartes, menos intereses pagas.' },
  { id: 'emergencia', label: 'Emergencias', tip: 'Apunta a cubrir 3 meses de gastos. Esta meta protege a todas las demás.' },
  { id: 'otro', label: 'Otra cosa', tip: 'Cada vez que te llegue plata, aparta un poquito. Lo pequeño y constante es lo que funciona.' },
]

export const topicOf = (g: Pick<Goal, 'topic'>): GoalTopic => (TOPICS.some((t) => t.id === g.topic) ? (g.topic as GoalTopic) : 'otro')
export const topicLabel = (t: GoalTopic) => TOPICS.find((x) => x.id === t)?.label ?? 'Otra cosa'
export const topicTip = (t: GoalTopic) => TOPICS.find((x) => x.id === t)?.tip ?? ''

export const isGoalDone = (g: Pick<Goal, 'saved' | 'target'>) => g.saved >= g.target

/** Acepta "tienda.com/producto" o "https://…" y devuelve una dirección http(s) segura, o null si no sirve. */
export function normalizeLink(raw: string): string | null {
  const s = raw.trim()
  if (!s) return null
  const withProto = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`
  try {
    const u = new URL(withProto)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (!u.hostname.includes('.')) return null
    return u.toString()
  } catch {
    return null
  }
}

export interface Suggestion {
  goal: Goal
  amount: number
  why: string
}

const MIN_STEP = 1_000

/**
 * Reparte una parte de la plata que acaba de llegar entre las metas que siguen abiertas. Por defecto aparta hasta el 20 %.
 * Con fecha límite pide lo que toca por mes para llegar a tiempo; sin fecha, el 10 % de lo que falta. Nunca pasa de lo que falta.
 */
export function suggestSplit(income: number, goals: Goal[], now = Date.now(), share = 0.2): Suggestion[] {
  const budget = Math.floor((income * share) / MIN_STEP) * MIN_STEP
  if (budget < MIN_STEP) return []
  const open = goals.filter((g) => !isGoalDone(g))
  if (open.length === 0) return []

  const wants = open.map((g) => {
    const left = g.target - g.saved
    if (g.deadline && g.deadline > now) {
      const months = Math.max(1, Math.ceil((g.deadline - now) / (30 * DAY)))
      return { goal: g, want: Math.min(left, left / months), why: 'para llegar a tiempo' }
    }
    if (g.deadline && g.deadline <= now) return { goal: g, want: Math.min(left, left * 0.25), why: 'ya pasó tu fecha: a recuperar' }
    return { goal: g, want: Math.min(left, left * 0.1), why: 'poquito a poquito' }
  })
  const total = wants.reduce((s, w) => s + w.want, 0)
  const scale = total > budget ? budget / total : 1

  return wants
    .map((w) => ({ goal: w.goal, amount: Math.min(w.goal.target - w.goal.saved, Math.floor((w.want * scale) / MIN_STEP) * MIN_STEP), why: w.why }))
    .filter((s) => s.amount >= MIN_STEP)
    .sort((a, z) => z.amount - a.amount)
}
