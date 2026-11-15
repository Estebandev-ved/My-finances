import type { StageInfo } from './market'

/* "Mercado hoy": el dólar del día y una idea educativa según tu colchón. Nada de esto es una recomendación de compra. */

export interface FxPoint {
  day: string
  rate: number
}

const KEEP = 14
const KEY = 'myfinance:fx-hist'
const HIDE_KEY = 'myfinance:market-today-hidden'

/** Guarda el precio de hoy (reemplaza el de hoy si ya había) y conserva solo los últimos días. */
export function recordRate(hist: FxPoint[], day: string, rate: number): FxPoint[] {
  return [...hist.filter((p) => p.day !== day), { day, rate }].sort((a, b) => a.day.localeCompare(b.day)).slice(-KEEP)
}

/** Cambio frente al último día anterior que tengamos. Nulo si aún no hay con qué comparar. */
export function changeVsPrevious(hist: FxPoint[], day: string, rate: number): { diff: number; pct: number } | null {
  const prev = [...hist].reverse().find((p) => p.day < day)
  if (!prev || prev.rate <= 0) return null
  const diff = rate - prev.rate
  return { diff, pct: (diff / prev.rate) * 100 }
}

/** Cuánto habrías juntado aportando `monthly` cada mes durante `months`, con una tasa efectiva anual de ejemplo. */
export function futureValue(monthly: number, months: number, annualRate: number): number {
  if (monthly <= 0 || months <= 0) return 0
  if (annualRate <= 0) return monthly * months
  const i = Math.pow(1 + annualRate, 1 / 12) - 1
  return monthly * ((Math.pow(1 + i, months) - 1) / i)
}

/** Tasas de ejemplo (efectiva anual) para enseñar el rango. NO son una oferta ni una promesa. */
export const EXAMPLE_RATES = { low: 0.06, high: 0.1 } as const

export interface MarketIdea {
  kind: 'cushion' | 'building' | 'ready' | 'small'
  title: string
  body: string
  /** Solo cuando ya hay colchón y plata libre: lo apartado cada mes y lo que sería en `months` con la tasa baja y la alta */
  sim?: { monthly: number; months: number; low: number; high: number }
}

const pesos = (n: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n))

/** La idea del día según el punto de partida (reutiliza `marketStage`). Primero colchón, luego explorar con poco. */
export function marketIdea(info: StageInfo, months = 12): MarketIdea {
  if (info.stage === 'cushion') {
    return {
      kind: 'cushion',
      title: 'Primero tu colchón',
      body: info.missing > 0 ? `Antes de pensar en invertir, junta ${pesos(info.missing)} para cubrir ${info.target} meses de gastos. Eso te cuida de los imprevistos.` : 'Anota tus gastos unas semanas y te digo cuánto colchón te conviene armar primero.',
    }
  }
  if (info.stage === 'building') {
    return {
      kind: 'building',
      title: 'Tu colchón va en camino',
      body: `Cubres ${info.months.toFixed(1)} de ${info.target} meses. Te faltan ${pesos(info.missing)}. Mientras tanto, mirar y aprender no cuesta nada.`,
    }
  }
  if (info.canExplore <= 0) {
    return { kind: 'small', title: 'Colchón al día', body: 'Cuando te sobre un poco más, aquí verás qué pasaría si lo apartas cada mes.' }
  }
  const monthly = info.canExplore
  return {
    kind: 'ready',
    title: 'Tu colchón está al día',
    body: `Si apartaras ${pesos(monthly)} cada mes (el 10 % de lo que tienes libre), en ${months} meses tendrías entre ${pesos(futureValue(monthly, months, EXAMPLE_RATES.low))} y ${pesos(futureValue(monthly, months, EXAMPLE_RATES.high))} con tasas de ejemplo del 6 % al 10 % anual.`,
    sim: { monthly, months, low: futureValue(monthly, months, EXAMPLE_RATES.low), high: futureValue(monthly, months, EXAMPLE_RATES.high) },
  }
}

export function loadHistory(): FxPoint[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    return Array.isArray(raw) ? raw.filter((p): p is FxPoint => !!p && typeof (p as FxPoint).day === 'string' && typeof (p as FxPoint).rate === 'number') : []
  } catch {
    return []
  }
}

export function saveHistory(hist: FxPoint[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(hist))
  } catch {
    /* sin almacenamiento */
  }
}

const OPENS_KEY = 'myfinance:market-today-opens'

/** Cuántas veces abrió la persona la tarjeta (solo en su teléfono; sirve para preguntarle si le sirve). */
export const marketOpens = (): number => {
  try {
    const n = Number(localStorage.getItem(OPENS_KEY))
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  } catch {
    return 0
  }
}

export const countMarketOpen = () => {
  try {
    localStorage.setItem(OPENS_KEY, String(marketOpens() + 1))
  } catch {
    /* sin almacenamiento */
  }
}

export const isHidden = () => {
  try {
    return localStorage.getItem(HIDE_KEY) === '1'
  } catch {
    return false
  }
}

export const setHidden = (hide: boolean) => {
  try {
    if (hide) localStorage.setItem(HIDE_KEY, '1')
    else localStorage.removeItem(HIDE_KEY)
  } catch {
    /* sin almacenamiento */
  }
}
