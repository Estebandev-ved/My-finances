/**
 * Mercado (fase 1, solo educativo): lista de seguimiento, revisión "antes de comprar" con los números de la persona
 * y atajos a comisionistas. La app NUNCA opera ni toca plata: la compra se hace en la app del comisionista.
 * Los precios los anota la persona (los ve en su comisionista): no hay fuente gratuita y confiable sin servidor.
 * La lista vive solo en este teléfono (localStorage), como la dirección de la wallet.
 */
import { useSyncExternalStore } from 'react'
import type { Goal, Pocket, Tx } from './db'

const DAY = 86_400_000

/* ───────────── Lista de seguimiento ───────────── */

export interface WatchItem {
  id: string
  symbol: string
  name: string
  currency: 'COP' | 'USD'
  /** Último precio que la persona anotó */
  price: number
  /** Cuándo lo anotó (ms) */
  priceAt: number
}

const KEY = 'myfinance:watchlist'
export const MAX_WATCH = 30

function read(): WatchItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter((w): w is WatchItem => !!w && typeof w.id === 'string' && typeof w.symbol === 'string' && typeof w.price === 'number' && w.price > 0 && (w.currency === 'COP' || w.currency === 'USD'))
      .map((w) => ({ id: w.id, symbol: w.symbol, name: String(w.name ?? ''), currency: w.currency, price: w.price, priceAt: Number(w.priceAt) || 0 }))
      .slice(0, MAX_WATCH)
  } catch {
    return []
  }
}

let state = read()
const listeners = new Set<() => void>()

function write(next: WatchItem[]) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
}

export const useWatchlist = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => state,
  )

/** Símbolo limpio en mayúsculas (AAPL, ECOPETROL.CL…) o null si no sirve. */
export const cleanSymbol = (raw: string): string | null => {
  const s = raw.trim().toUpperCase()
  return /^[A-Z0-9][A-Z0-9.:-]{0,11}$/.test(s) ? s : null
}

export type AddResult = { ok: true } | { ok: false; reason: string }

export function addWatch(input: { symbol: string; name: string; currency: 'COP' | 'USD'; price: number }, now = Date.now()): AddResult {
  const symbol = cleanSymbol(input.symbol)
  if (!symbol) return { ok: false, reason: 'El símbolo no es válido. Usa letras y números, por ejemplo AAPL.' }
  if (!(input.price > 0) || !Number.isFinite(input.price)) return { ok: false, reason: 'Escribe el precio que ves en tu comisionista (mayor que cero).' }
  if (state.some((w) => w.symbol === symbol)) return { ok: false, reason: 'Ya sigues ese símbolo. Actualiza su precio en la lista.' }
  if (state.length >= MAX_WATCH) return { ok: false, reason: `Puedes seguir hasta ${MAX_WATCH}. Quita alguno primero.` }
  write([{ id: `${symbol}-${now}`, symbol, name: input.name.trim().slice(0, 40), currency: input.currency, price: input.price, priceAt: now }, ...state])
  return { ok: true }
}

export function updateWatchPrice(id: string, price: number, now = Date.now()) {
  if (!(price > 0) || !Number.isFinite(price)) return
  write(state.map((w) => (w.id === id ? { ...w, price, priceAt: now } : w)))
}

export const removeWatch = (id: string) => write(state.filter((w) => w.id !== id))

/** Dónde ver el precio actual de un símbolo (búsqueda; sin depender de ninguna API). */
export const quoteUrl = (symbol: string) => `https://www.google.com/search?q=${encodeURIComponent(`${symbol} acción precio`)}`

/** Hace cuántos días se anotó el precio (para avisar que puede estar viejo). */
export const priceAgeDays = (w: Pick<WatchItem, 'priceAt'>, now = Date.now()) => Math.max(0, Math.floor((now - w.priceAt) / DAY))

/* ───────────── Comisionistas ───────────── */

export type AssetKind = 'stock' | 'crypto' | 'fx'

export interface Broker {
  id: string
  name: string
  url: string
  /** Colombia = vigilado por la Superfinanciera (verifícalo); Internacional = opera fuera */
  where: 'CO' | 'INT'
  note: string
  /** Qué tipo de activo se compra ahí */
  kinds: AssetKind[]
}

export const BROKERS: Broker[] = [
  { id: 'trii', name: 'Trii', url: 'https://trii.co', where: 'CO', note: 'Acciones colombianas y de EE. UU., desde la app.', kinds: ['stock'] },
  { id: 'tyba', name: 'Tyba', url: 'https://tyba.com.co', where: 'CO', note: 'Fondos y portafolios, con montos bajos.', kinds: ['stock'] },
  { id: 'hapi', name: 'Hapi', url: 'https://www.hapi.trade', where: 'INT', note: 'Acciones y ETF de EE. UU. desde Latinoamérica.', kinds: ['stock'] },
  { id: 'binance', name: 'Binance', url: 'https://www.binance.com', where: 'INT', note: 'Exchange de criptomonedas.', kinds: ['crypto'] },
  { id: 'etoro', name: 'eToro', url: 'https://www.etoro.com', where: 'INT', note: 'Plataforma internacional con acciones, cripto y divisas.', kinds: ['stock', 'crypto', 'fx'] },
]

/* ───────────── Gráficas en vivo (las dibuja TradingView; Myfinance no recibe los precios) ───────────── */

export interface ChartPick {
  /** Símbolo en formato de TradingView (BOLSA:SÍMBOLO) */
  symbol: string
  label: string
  kind: AssetKind
}

export const CHART_PICKS: ChartPick[] = [
  { symbol: 'BINANCE:BTCUSDT', label: 'Bitcoin', kind: 'crypto' },
  { symbol: 'BINANCE:ETHUSDT', label: 'Ethereum', kind: 'crypto' },
  { symbol: 'BINANCE:SOLUSDT', label: 'Solana', kind: 'crypto' },
  { symbol: 'NASDAQ:AAPL', label: 'Apple', kind: 'stock' },
  { symbol: 'NASDAQ:NVDA', label: 'Nvidia', kind: 'stock' },
  { symbol: 'NASDAQ:TSLA', label: 'Tesla', kind: 'stock' },
  { symbol: 'FX_IDC:USDCOP', label: 'Dólar/Peso', kind: 'fx' },
  { symbol: 'FX:EURUSD', label: 'Euro/Dólar', kind: 'fx' },
]

/** Símbolo de TradingView limpio (BOLSA:SÍMBOLO o solo SÍMBOLO) o null. */
export const cleanChartSymbol = (raw: string): string | null => {
  const s = raw.trim().toUpperCase()
  return /^[A-Z0-9_]{1,16}(:[A-Z0-9._-]{1,16})?$/.test(s) ? s : null
}

export function assetKind(symbol: string): AssetKind {
  const known = CHART_PICKS.find((p) => p.symbol === symbol)
  if (known) return known.kind
  if (/^(FX|FX_IDC|OANDA|FOREXCOM):/.test(symbol)) return 'fx'
  if (/^(BINANCE|COINBASE|BYBIT|KRAKEN|BITSTAMP|CRYPTO):|USDT$/.test(symbol)) return 'crypto'
  return 'stock'
}

export const brokersFor = (kind: AssetKind) => BROKERS.filter((b) => b.kinds.includes(kind))

/* ───────────── Revisión "antes de comprar" ───────────── */

export interface Averages {
  /** Gasto mensual promedio de los últimos 90 días */
  expense: number
  /** Ingreso mensual promedio de los últimos 90 días */
  income: number
}

export function monthlyAverages(txs: Pick<Tx, 'type' | 'amount' | 'date'>[], now = Date.now()): Averages {
  const from = now - 90 * DAY
  let expense = 0
  let income = 0
  for (const t of txs) {
    if (t.date < from || t.date > now) continue
    if (t.type === 'expense') expense += t.amount
    else income += t.amount
  }
  return { expense: expense / 3, income: income / 3 }
}

/** Lo guardado en metas o bolsillos de ahorro cuyo nombre habla de emergencias o imprevistos. */
export function emergencySaved(goals: Pick<Goal, 'name' | 'saved'>[], pockets: Pick<Pocket, 'name' | 'kind' | 'saved'>[]): number {
  const re = /emergencia|imprevisto|colch[oó]n/i
  return [...goals.map((g) => ({ n: g.name, s: g.saved })), ...pockets.filter((p) => p.kind === 'save').map((p) => ({ n: p.name, s: p.saved ?? 0 }))]
    .filter((x) => re.test(x.n))
    .reduce((s, x) => s + Math.max(0, x.s), 0)
}

export interface ReviewInput {
  /** Cuánto piensa poner (COP) */
  amount: number
  /** Plata personal libre hoy, después de lo apartado */
  free: number
  emergency: number
  monthlyExpense: number
  monthlyIncome: number
  /** Ingreso variable: pide un colchón más grande */
  flexible: boolean
}

export interface Check {
  id: 'cushion' | 'share' | 'left'
  level: 'ok' | 'warn' | 'stop'
  title: string
  detail: string
}

export interface Review {
  checks: Check[]
  verdict: 'ok' | 'wait' | 'stop'
}

const pesos = (n: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n))

export function reviewPurchase(i: ReviewInput): Review {
  const checks: Check[] = []

  // 1) Fondo de imprevistos frente a lo que gastas al mes
  const target = i.flexible ? 6 : 3
  if (i.monthlyExpense <= 0) {
    checks.push({ id: 'cushion', level: 'warn', title: 'No pude medir tu colchón', detail: 'Anota tus gastos unas semanas y comparo tu fondo de imprevistos con lo que gastas al mes.' })
  } else {
    const months = i.emergency / i.monthlyExpense
    const text = `Tu fondo de imprevistos cubre ${months.toFixed(1)} meses de gasto. Lo sano para ti son ${target}${i.flexible ? ' (tu ingreso cambia)' : ''}.`
    checks.push({ id: 'cushion', level: months >= target ? 'ok' : months >= 1 ? 'warn' : 'stop', title: months >= target ? 'Tu colchón está al día' : 'Tu colchón aún es corto', detail: text })
  }

  // 2) Qué parte de lo que ganas es esta compra
  if (i.monthlyIncome <= 0) {
    checks.push({ id: 'share', level: 'warn', title: 'No tengo tus ingresos', detail: 'Anota tus ingresos para saber qué parte de lo que ganas pondrías aquí.' })
  } else {
    const pct = (i.amount / i.monthlyIncome) * 100
    const level = pct <= 10 ? 'ok' : pct <= 25 ? 'warn' : 'stop'
    checks.push({ id: 'share', level, title: level === 'ok' ? 'Es una parte pequeña de tu mes' : 'Es bastante frente a tu ingreso', detail: `Serían ${pesos(i.amount)}, el ${Math.round(pct)} % de lo que te entra al mes (${pesos(i.monthlyIncome)}). Como guía, hasta el 10 % es cómodo.` })
  }

  // 3) Qué te queda libre después
  const left = i.free - i.amount
  const level = left < 0 ? 'stop' : left >= i.monthlyExpense ? 'ok' : 'warn'
  checks.push({
    id: 'left',
    level,
    title: left < 0 ? 'No te alcanza con lo que tienes libre' : level === 'ok' ? 'Te queda con qué vivir' : 'Te quedaría muy poco libre',
    detail: left < 0 ? `Tienes libre ${pesos(i.free)} y esto son ${pesos(i.amount)}.` : `Después de esto te quedarían ${pesos(left)} libres${i.monthlyExpense > 0 ? `, y gastas unos ${pesos(i.monthlyExpense)} al mes` : ''}.`,
  })

  const verdict = checks.some((c) => c.level === 'stop') ? 'stop' : checks.some((c) => c.level === 'warn') ? 'wait' : 'ok'
  return { checks, verdict }
}

export const VERDICT_TEXT: Record<Review['verdict'], { title: string; body: string }> = {
  ok: { title: 'Tus números lo permiten', body: 'Esto no es una recomendación de comprar. Solo dice que, con lo que anotaste, no pondrías en aprietos tu día a día.' },
  wait: { title: 'Piénsalo con calma', body: 'Algo todavía no está del todo firme. Quizá sea mejor reforzar eso primero o poner un monto más pequeño.' },
  stop: { title: 'Mejor espera por ahora', body: 'Con tus números de hoy, esta compra te pondría en aprietos. Primero arma tu colchón o baja el monto.' },
}

/* ───────────── Tu punto de partida: la experiencia del Mercado según tu plata ───────────── */

export type MarketStage = 'cushion' | 'building' | 'ready'

export interface StageInput {
  /** Plata personal libre hoy, después de lo apartado */
  free: number
  emergency: number
  monthlyExpense: number
  /** Ingreso variable: pide un colchón más grande */
  flexible: boolean
}

export interface StageInfo {
  stage: MarketStage
  /** Meses de gasto que cubre tu colchón hoy */
  months: number
  /** Meses de colchón que te convienen */
  target: number
  /** Cuánto te falta para el colchón sano (COP) */
  missing: number
  /** Cuánto podrías mirar/explorar sin apretarte: el 10 % de lo libre, solo si el colchón está al día */
  canExplore: number
  /** Gráfica con la que arranca la guía */
  startChart: string
}

/** En qué punto estás para entrar al Mercado: primero colchón, luego aprender mirando, luego explorar con poco. */
export function marketStage(i: StageInput): StageInfo {
  const target = i.flexible ? 6 : 3
  const months = i.monthlyExpense > 0 ? i.emergency / i.monthlyExpense : 0
  const missing = Math.max(0, Math.round(i.monthlyExpense * target - i.emergency))
  const stage: MarketStage = i.monthlyExpense <= 0 || months < 1 ? 'cushion' : months < target ? 'building' : 'ready'
  const canExplore = stage === 'ready' ? Math.max(0, Math.round((i.free * 0.1) / 1000) * 1000) : 0
  return { stage, months, target, missing, canExplore, startChart: stage === 'cushion' ? 'FX_IDC:USDCOP' : CHART_PICKS[0].symbol }
}

/** Una idea corta para entender lo que estás mirando, según el tipo de activo. */
export const ASSET_TIPS: Record<AssetKind, { title: string; body: string }> = {
  crypto: { title: 'Mucho sube y baja', body: 'Una cripto puede moverse 10 % en un solo día, para arriba o para abajo. Por eso se mira con calma y solo con plata que no necesitas.' },
  stock: { title: 'Una parte de una empresa', body: 'Comprar una acción es ser dueño de un pedacito. Su precio cambia con las noticias y los resultados de la empresa.' },
  fx: { title: 'El dólar sí te toca', body: 'Si sube el dólar, lo importado y muchos precios suben también. Mirarlo ayuda a entender por qué todo cambia de precio.' },
}
