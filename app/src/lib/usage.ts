import { bogotaIso } from './clock'
import { hasHabitConsent } from './consent'

/**
 * Tiempo de uso de la app, para entender hábitos (cuánto y a qué hora). Solo cuenta segundos con la app a la vista
 * y con actividad reciente; nunca guarda qué se ve ni montos. Solo se registra si la persona aceptó los datos de hábito.
 * Vive en este dispositivo; hacia afuera sale únicamente el resumen (`UsageSummary`), junto con las cifras compartidas.
 */

const KEY = 'myfinance:usage'
const KEEP_DAYS = 30
const BOGOTA_OFFSET = 5 * 3_600_000
/** Si pasan más de 30 min sin uso, la siguiente vez cuenta como una sesión nueva. */
const SESSION_GAP = 30 * 60_000

export interface UsageDay {
  /** segundos activos del día */
  s: number
  /** sesiones del día */
  n: number
  /** segundos por hora (0–23, hora de Colombia) */
  h: number[]
  /** segundos por pantalla (solo el primer tramo de la ruta) */
  sc: Record<string, number>
}

export interface UsageState {
  v: 1
  last: number
  days: Record<string, UsageDay>
}

/** Lo único que sale de este dispositivo. Minutos, sin datos de qué se hizo. */
export interface UsageSummary {
  /** minutos por hora del día en los últimos 30 días (24 valores, hora de Colombia) */
  hours: number[]
  /** minutos por día de la semana en los últimos 30 días (0 = domingo) */
  week: number[]
  /** minutos de cada uno de los últimos 14 días (el último es hoy) */
  days14: number[]
  /** sesiones de los últimos 7 días */
  sessions7: number
  /** pantallas con más tiempo (minutos) */
  screens: { k: string; m: number }[]
}

export const emptyUsage = (): UsageState => ({ v: 1, last: 0, days: {} })

const emptyDay = (): UsageDay => ({ s: 0, n: 0, h: new Array(24).fill(0), sc: {} })

/** "/mas/logros" → "mas"; "/" → "inicio". Nunca incluye identificadores. */
export function screenOf(pathname: string): string {
  const seg = pathname.split('/').filter(Boolean)[0]
  return seg && /^[a-z-]{1,24}$/.test(seg) ? seg : seg ? 'otra' : 'inicio'
}

const isoShift = (iso: string, days: number) => bogotaIso(Date.parse(`${iso}T12:00:00Z`) + BOGOTA_OFFSET + days * 86_400_000)

/** Suma `secs` segundos de uso en `screen` al instante `now`. Devuelve un estado nuevo (no muta el anterior). */
export function recordSeconds(state: UsageState, now: number, secs: number, screen: string): UsageState {
  if (!(secs > 0)) return state
  const iso = bogotaIso(now)
  const hour = new Date(now - BOGOTA_OFFSET).getUTCHours()
  const prev = state.days[iso] ?? emptyDay()
  const day: UsageDay = { s: prev.s + secs, n: prev.n + (state.last === 0 || now - state.last > SESSION_GAP ? 1 : 0), h: prev.h.slice(), sc: { ...prev.sc } }
  day.h[hour] += secs
  day.sc[screen] = (day.sc[screen] ?? 0) + secs

  const days = { ...state.days, [iso]: day }
  const oldest = isoShift(iso, -(KEEP_DAYS - 1))
  for (const k of Object.keys(days)) if (k < oldest) delete days[k]
  return { v: 1, last: now, days }
}

const toMin = (secs: number) => Math.round(secs / 6) / 10

/** Resumen compartible: horas pico, días fuertes, últimos 14 días, sesiones y pantallas. null si aún no hay uso. */
export function summarizeUsage(state: UsageState, now = Date.now()): UsageSummary | null {
  const iso = bogotaIso(now)
  const keys = Object.keys(state.days)
  if (!keys.length) return null

  const hours = new Array<number>(24).fill(0)
  const week = new Array<number>(7).fill(0)
  const screens = new Map<string, number>()
  for (const k of keys) {
    const d = state.days[k]
    d.h.forEach((s, i) => (hours[i] += s))
    week[new Date(`${k}T12:00:00Z`).getUTCDay()] += d.s
    for (const [name, s] of Object.entries(d.sc)) screens.set(name, (screens.get(name) ?? 0) + s)
  }
  const days14 = Array.from({ length: 14 }, (_, i) => toMin(state.days[isoShift(iso, i - 13)]?.s ?? 0))
  let sessions7 = 0
  for (let i = 0; i < 7; i++) sessions7 += state.days[isoShift(iso, -i)]?.n ?? 0

  return {
    hours: hours.map(toMin),
    week: week.map(toMin),
    days14,
    sessions7,
    screens: [...screens.entries()]
      .sort((a, z) => z[1] - a[1])
      .slice(0, 5)
      .map(([k, s]) => ({ k, m: toMin(s) })),
  }
}

/* ───────────── Almacenamiento y medición en vivo ───────────── */

export function loadUsage(): UsageState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyUsage()
    const p = JSON.parse(raw) as UsageState
    return p && p.v === 1 && typeof p.days === 'object' && p.days ? p : emptyUsage()
  } catch {
    return emptyUsage()
  }
}

function saveUsage(state: UsageState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* sin almacenamiento */
  }
}

/** Borra lo medido (si la persona retira el permiso de hábitos). */
export function clearUsage() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* sin almacenamiento */
  }
}

const TICK_MS = 5000
/** Sin tocar, desplazar ni teclear por más de esto, se considera que no está usando la app. */
const IDLE_MS = 60_000

/**
 * Empieza a medir. `getScreen` dice en qué pantalla está. Cuenta cada 5 s solo si la app está a la vista,
 * hubo actividad en el último minuto y existe el permiso de hábitos. Devuelve la función para detenerlo.
 */
export function startUsageTracking(getScreen: () => string): () => void {
  let lastTick = Date.now()
  let lastTouch = lastTick
  const touch = () => {
    lastTouch = Date.now()
  }
  const tick = () => {
    const now = Date.now()
    const secs = Math.min((now - lastTick) / 1000, TICK_MS / 1000 + 5)
    lastTick = now
    if (document.visibilityState !== 'visible' || now - lastTouch > IDLE_MS || !hasHabitConsent()) return
    saveUsage(recordSeconds(loadUsage(), now, secs, getScreen()))
  }
  const onVisible = () => {
    lastTick = Date.now()
    lastTouch = lastTick
  }
  const id = window.setInterval(tick, TICK_MS)
  const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
  events.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }))
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    window.clearInterval(id)
    events.forEach((e) => window.removeEventListener(e, touch, { capture: true }))
    document.removeEventListener('visibilitychange', onVisible)
  }
}
