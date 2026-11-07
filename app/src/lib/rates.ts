import { useSyncExternalStore } from 'react'
import { db } from './db'

const KEY = 'myfinance:fx'
const MIN_INTERVAL = 5 * 60_000

interface FxState {
  /** Actualizar el precio del USDT solo, cada vez que se abre la app */
  auto: boolean
  /** Última vez que se actualizó (ms) */
  at: number | null
  rate: number | null
  source: string | null
  busy: boolean
  error: boolean
}

function load(): FxState {
  try {
    const raw = localStorage.getItem(KEY)
    const p = raw ? (JSON.parse(raw) as Partial<FxState>) : {}
    return { auto: p.auto ?? true, at: p.at ?? null, rate: p.rate ?? null, source: p.source ?? null, busy: false, error: false }
  } catch {
    return { auto: true, at: null, rate: null, source: null, busy: false, error: false }
  }
}

let state = load()
const listeners = new Set<() => void>()
const set = (patch: Partial<FxState>) => {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify({ auto: state.auto, at: state.at, rate: state.rate, source: state.source }))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
}

export const useFx = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => state,
  )

async function getJson(url: string): Promise<unknown> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 6000)
  try {
    const r = await fetch(url, { signal: ctl.signal })
    if (!r.ok) throw new Error(String(r.status))
    return await r.json()
  } finally {
    clearTimeout(t)
  }
}

const sane = (n: unknown): n is number => typeof n === 'number' && n > 1000 && n < 20000

/** Precio de 1 USDT en pesos colombianos. Primero CoinGecko; si falla, el dólar del día (USDT ≈ USD). */
export async function fetchUsdtCop(): Promise<{ rate: number; source: string }> {
  try {
    const d = (await getJson('https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=cop')) as { tether?: { cop?: number } }
    if (sane(d.tether?.cop)) return { rate: d.tether.cop, source: 'CoinGecko' }
  } catch {
    /* probamos la otra fuente */
  }
  const d = (await getJson('https://open.er-api.com/v6/latest/USD')) as { rates?: { COP?: number } }
  if (sane(d.rates?.COP)) return { rate: d.rates.COP, source: 'dólar del día' }
  throw new Error('sin precio')
}

/** Actualiza el cambio de tu cuenta de Binance. Sin `force`, respeta la preferencia y no repite antes de 5 minutos. */
export async function refreshRate(force = false) {
  if (state.busy || (!force && !state.auto)) return
  if (!force && state.at && Date.now() - state.at < MIN_INTERVAL) return
  set({ busy: true, error: false })
  try {
    const { rate, source } = await fetchUsdtCop()
    const rounded = Math.round(rate)
    await db.accounts.filter((a) => a.currency === 'USDT').modify({ rateToCop: rounded })
    set({ rate: rounded, source, at: Date.now(), busy: false })
  } catch {
    set({ busy: false, error: true })
  }
}

export const setFxAuto = (auto: boolean) => {
  set({ auto })
  if (auto) void refreshRate(true)
}

export function fxAgo(at: number | null) {
  if (!at) return 'nunca'
  const min = Math.round((Date.now() - at) / 60_000)
  if (min < 1) return 'ahora mismo'
  if (min < 60) return `hace ${min} min`
  return `hace ${Math.round(min / 60)} h`
}
