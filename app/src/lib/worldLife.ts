import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { bogotaIso } from './clock'
import { useCoach } from './coach'
import { db } from './db'

const DAY = 86_400_000

/** Fechas especiales que decoran tu mundo solas. */
export type Season = 'navidad' | 'julio20' | 'quincena' | null

export const SEASON_LABEL: Record<Exclude<Season, null>, string> = {
  navidad: 'Es Navidad en tu mundo',
  julio20: 'Se celebra el 20 de julio',
  quincena: 'Es día de quincena',
}

/** Navidad: 1 dic – 6 ene. 20 de julio: del 14 al 21. Quincena: 14–16 y 29–31 (y el 1). Hora de Colombia. */
export function seasonOf(ms: number): Season {
  const [, m, d] = bogotaIso(ms).split('-').map(Number)
  if (m === 12 || (m === 1 && d <= 6)) return 'navidad'
  if (m === 7 && d >= 14 && d <= 21) return 'julio20'
  if ((d >= 14 && d <= 16) || d >= 29 || d === 1) return 'quincena'
  return null
}

/** El clima solo refleja tu salud financiera con suavidad: nunca hay tormenta ni regaño. */
export type Weather = 'sun' | 'cloudy'
export const weatherOf = (score: number, enough: boolean): Weather => (enough && score < 45 ? 'cloudy' : 'sun')

export interface Neighbor {
  id: 'granizo' | 'brownie' | 'don-preston'
  /** Por qué aparece, para mostrarlo en pantalla */
  why: string
}

/** Quién pasa por tu mundo según lo que haces. */
export function neighborsOf(a: { salesLast14: number; salesTotal: number; activeLoans: number }): Neighbor[] {
  const out: Neighbor[] = []
  if (a.salesLast14 > 0) out.push({ id: 'granizo', why: 'Montó su puesto porque vendiste esta quincena' })
  if (a.salesTotal >= 10) out.push({ id: 'brownie', why: 'Llegó con brownies porque ya llevas 10 ventas' })
  if (a.activeLoans > 0) out.push({ id: 'don-preston', why: 'Pasa a saludar porque tienes plata prestada por cobrar' })
  return out
}

/** Datos cortos (30 s) que salen al abrir el baúl del día. */
const CHEST_TIPS = [
  'Regla 50/30/20: la mitad para lo necesario, 30% para gustos y 20% para ahorrar. Ajústala a tu realidad.',
  'Antes de comprar algo caro, espera 24 horas. Si al otro día lo sigues queriendo, ahí sí.',
  'Los gastos hormiga no se sienten, pero suman: un tinto diario son casi $90.000 al mes.',
  'Un colchón de emergencia de 1 mes de gastos ya te cambia la cabeza. Empieza con poquito.',
  'Pagar primero lo que debes con más interés te ahorra más que pagar parejo.',
  'Pagarte a ti primero: aparta el ahorro apenas llega la plata, no al final del mes.',
  'Anotar un gasto toma 5 segundos. No anotar cuesta mucho más.',
  'Comparar el precio por unidad (no por paquete) te ahorra en el mercado sin sufrir.',
  'Si prestas plata, ponle fecha de pago y anótalo: cuida la amistad y la plata.',
  'Una meta con fecha y monto se cumple más que un "quiero ahorrar".',
]

/** El dato del baúl de ese día: el mismo todo el día y distinto cada día. */
export function chestTip(dayIso: string): string {
  const n = dayIso.split('-').reduce((s, p) => s + Number(p), 0)
  return CHEST_TIPS[n % CHEST_TIPS.length]
}

/** Lo que dice Tití al entrar al mundo: celebra, avisa de lo nuevo y nunca regaña. */
export function rufoWorldSays(a: { daysAway: number; ready: number; chestReady: boolean; streak: number }): string {
  if (a.daysAway >= 3) return `¡Qué bueno verte de nuevo, socio! Tu mundo te estuvo esperando${a.chestReady ? ' y el baúl de hoy también' : ''}.`
  if (a.ready > 0) return a.ready === 1 ? '¡Tienes algo nuevo para reclamar! Míralo abajo en tus misiones.' : `¡Tienes ${a.ready} cosas nuevas para reclamar! Míralas abajo en tus misiones.`
  if (a.chestReady) return 'El baúl de hoy está listo. ¡Ábrelo!'
  if (a.streak >= 7) return `Tu brasero lleva ${a.streak} días encendido. ¡Así se hace!`
  return 'Mira cómo va quedando. Cada día que anotas, tu mundo crece un poquito.'
}

export interface WorldLife {
  season: Season
  weather: Weather
  neighbors: Neighbor[]
}

/** Lo que da vida al mundo, calculado en el teléfono. */
export function useWorldLife(): WorldLife {
  const coach = useCoach()
  const counts = useLiveQuery(async () => {
    const now = Date.now()
    const [txs, loans] = await Promise.all([db.transactions.where('type').equals('sale').toArray(), db.loans.toArray()])
    return {
      salesLast14: txs.filter((t) => t.date > now - 14 * DAY).length,
      salesTotal: txs.length,
      activeLoans: loans.length,
    }
  })
  const [season] = useState(() => seasonOf(Date.now()))
  return {
    season,
    weather: coach ? weatherOf(coach.score, coach.enough) : 'sun',
    neighbors: counts ? neighborsOf(counts) : [],
  }
}
