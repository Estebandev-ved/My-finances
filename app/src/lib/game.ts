import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { PREFS_EVENT } from './avatar'
import { COMEBACK_COINS } from './comeback'
import { useFounder } from './founder'
import { db, type Goal, type Pocket, type Tx } from './db'
import { LESSONS } from './lessons'

const DAY = 86_400_000

/* ───────────── Lo único que se guarda: lecciones hechas y retos cobrados ───────────── */

interface Saved {
  /** id de lección → cuándo la terminó */
  lessons: Record<string, number>
  /** "semana:reto" ya cobrados (dan XP una sola vez) */
  claimed: string[]
  /** Objetos del mundo que la persona ya reclamó (para siempre) */
  items: string[]
  /** Último día (AAAA-MM-DD) en que abrió el baúl diario */
  chestDay: string
  /** Cuántos baúles lleva abiertos */
  chests: number
  /** Color del techo de la casa */
  roof: string
  /** Dónde puso cada objeto: id → posición elegida */
  slots: Record<string, number>
  /** Monedas de Tití (solo dentro de la app, sin valor en plata real) */
  coins: number
  /** Colores de techo especiales ya comprados con monedas */
  roofs: string[]
  /** Ítems del avatar comprados con monedas (clave "ranura:id") */
  wardrobe: string[]
  /** La persona dejó que sus amigos de retos visiten su mundo (solo se publica etapa, racha, nivel y objetos; nunca montos) */
  share: boolean
  /** Días (inicio del día, ms) en que la persona marcó "hoy no gasté": cuentan para la racha */
  quiet: number[]
  /** Último día (AAAA-MM-DD) en que revisó cómo va (paso 2 de la ruta diaria) */
  reviewDay: string
  /** Último día (AAAA-MM-DD) en que completó la ruta y cobró su premio */
  pathDay: string
  /** Días en que completó la ruta (los últimos 60), para medir si el hábito se pega */
  pathDays: string[]
  /** Día (AAAA-MM-DD) de la última predicción de gasto y cuánto predijo */
  predictDay: string
  predictAmount: number
  /** Último día (AAAA-MM-DD) en que jugó el duelo relámpago */
  duelDay: string
}

const KEY = 'myfinance:game'

const EMPTY: Saved = { lessons: {}, claimed: [], items: [], chestDay: '', chests: 0, roof: '', slots: {}, coins: 0, roofs: [], wardrobe: [], share: false, quiet: [], reviewDay: '', pathDay: '', pathDays: [], predictDay: '', predictAmount: 0, duelDay: '' }
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

function read(): Saved {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Saved>
      return {
        lessons: p.lessons && typeof p.lessons === 'object' ? Object.fromEntries(Object.entries(p.lessons).filter(([, v]) => typeof v === 'number')) : {},
        claimed: Array.isArray(p.claimed) ? p.claimed.filter((c): c is string => typeof c === 'string').slice(-400) : [],
        items: Array.isArray(p.items) ? [...new Set(p.items.filter((c): c is string => typeof c === 'string'))].slice(0, 80) : [],
        chestDay: typeof p.chestDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.chestDay) ? p.chestDay : '',
        chests: typeof p.chests === 'number' && Number.isInteger(p.chests) && p.chests >= 0 ? Math.min(p.chests, 99_999) : 0,
        roof: typeof p.roof === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.roof) ? p.roof : '',
        slots: p.slots && typeof p.slots === 'object' ? Object.fromEntries(Object.entries(p.slots).filter(([, v]) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 5)) : {},
        coins: typeof p.coins === 'number' && Number.isInteger(p.coins) && p.coins >= 0 ? Math.min(p.coins, 9_999_999) : 0,
        roofs: Array.isArray(p.roofs) ? [...new Set(p.roofs.filter((c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)))].slice(0, 20) : [],
        wardrobe: Array.isArray(p.wardrobe) ? [...new Set(p.wardrobe.filter((c): c is string => typeof c === 'string' && /^[a-zA-Z]{2,12}:[a-z0-9]{1,12}$/.test(c)))].slice(0, 120) : [],
        share: p.share === true,
        quiet: Array.isArray(p.quiet) ? [...new Set(p.quiet.filter((d): d is number => typeof d === 'number' && Number.isInteger(d) && d > 0))].sort((a, z) => a - z).slice(-400) : [],
        reviewDay: typeof p.reviewDay === 'string' && ISO_DAY.test(p.reviewDay) ? p.reviewDay : '',
        pathDay: typeof p.pathDay === 'string' && ISO_DAY.test(p.pathDay) ? p.pathDay : '',
        pathDays: Array.isArray(p.pathDays) ? [...new Set(p.pathDays.filter((d): d is string => typeof d === 'string' && ISO_DAY.test(d)))].sort().slice(-60) : [],
        predictDay: typeof p.predictDay === 'string' && ISO_DAY.test(p.predictDay) ? p.predictDay : '',
        predictAmount: typeof p.predictAmount === 'number' && Number.isFinite(p.predictAmount) && p.predictAmount >= 0 ? Math.min(Math.round(p.predictAmount), 999_999_999) : 0,
        duelDay: typeof p.duelDay === 'string' && ISO_DAY.test(p.duelDay) ? p.duelDay : '',
      }
    }
  } catch {
    /* sin almacenamiento */
  }
  return { ...EMPTY }
}

let saved = read()
const listeners = new Set<() => void>()

function write(next: Saved) {
  saved = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
  window.dispatchEvent(new Event(PREFS_EVENT))
}

export const useSavedGame = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => saved,
  )

export const completeLesson = (id: string) => {
  if (!LESSONS.some((l) => l.id === id) || saved.lessons[id]) return
  write({ ...saved, lessons: { ...saved.lessons, [id]: Date.now() } })
}

export const claimChallenges = (keys: string[]) => {
  const fresh = keys.filter((k) => !saved.claimed.includes(k))
  if (fresh.length) write({ ...saved, claimed: [...saved.claimed, ...fresh] })
}

/** "Hoy no gasté": el día cuenta para la racha aunque no haya movimientos (la persona lo declara). */
export const markQuietDay = (now = Date.now()) => {
  const day = startOfDay(now)
  if (saved.quiet.includes(day)) return
  write({ ...saved, quiet: [...saved.quiet, day].slice(-400) })
}

/** Paso 2 de la ruta diaria: ya miró cómo va hoy. */
export const markReviewed = (day: string) => {
  if (ISO_DAY.test(day) && saved.reviewDay !== day) write({ ...saved, reviewDay: day })
}

/** Misión "¿Cuánto gastarás hoy?": guarda la predicción del día (se puede cambiar el mismo día). */
export const setPrediction = (day: string, amount: number) => {
  if (!ISO_DAY.test(day) || !Number.isFinite(amount) || amount < 0) return
  write({ ...saved, predictDay: day, predictAmount: Math.min(Math.round(amount), 999_999_999) })
}

/** Misión "Duelo relámpago": ya jugó hoy. */
export const markDuel = (day: string) => {
  if (ISO_DAY.test(day) && saved.duelDay !== day) write({ ...saved, duelDay: day })
}

/** Jefe del domingo: 10 monedas de Tití (sin valor real) y XP, una sola vez por semana (`key` viene de `bossKey`). */
export const BOSS_COINS = 10
export const claimBoss = (key: string): boolean => {
  if (!/^jefe:\d{4}-\d{2}-\d{2}$/.test(key) || saved.claimed.includes(key)) return false
  write({ ...saved, coins: saved.coins + BOSS_COINS, claimed: [...saved.claimed, key] })
  return true
}

/** Premio de completar la ruta del día: 5 monedas de Tití (sin valor real) y XP, una sola vez por día. */
export const PATH_COINS = 5
export const claimPathReward = (day: string): boolean => {
  if (!ISO_DAY.test(day) || saved.pathDay === day) return false
  write({ ...saved, pathDay: day, pathDays: [...new Set([...saved.pathDays, day])].sort().slice(-60), coins: saved.coins + PATH_COINS, claimed: [...saved.claimed, `ruta:${day}`] })
  return true
}

/** Premio por dejar pasar un antojo en el Enfriador: 3 monedas de Tití (sin valor real) y XP, una sola vez por antojo. */
export const RESIST_COINS = 3
export const claimResist = (wishId: number): boolean => {
  const key = `resiste:${wishId}`
  if (!Number.isInteger(wishId) || saved.claimed.includes(key)) return false
  write({ ...saved, coins: saved.coins + RESIST_COINS, claimed: [...saved.claimed, key] })
  return true
}

/** Regalo de regreso (ver `comeback.ts`): `COMEBACK_COINS` monedas de Tití (sin valor real) y XP, una sola vez por día de regreso. */
export const claimComeback = (day: string): boolean => {
  const key = `vuelta:${day}`
  if (!ISO_DAY.test(day) || saved.claimed.includes(key)) return false
  write({ ...saved, coins: saved.coins + COMEBACK_COINS, claimed: [...saved.claimed, key] })
  return true
}

/** Sello de por vida (ver `gift.ts`): queda en `claimed` para siempre. */
export const SEAL_KEY = 'sello-vida'
/** Recibe el regalo del correo: el sello y sus monedas de Tití (sin valor real), una sola vez. `coins` 0 = solo el sello (ya reclamado en otro dispositivo). */
export const claimLifetimeSeal = (coins: number): boolean => {
  if (saved.claimed.includes(SEAL_KEY)) return false
  const c = Number.isInteger(coins) ? Math.max(0, Math.min(coins, 500)) : 0
  write({ ...saved, coins: saved.coins + c, claimed: [...saved.claimed, SEAL_KEY] })
  return true
}

/** Cuántos de los últimos 14 días completó la ruta (para las cifras resumen, solo si la persona aceptó compartir hábitos). */
export const pathDaysLast14 = (pathDays: string[], todayIso: string) => {
  const from = new Date(Date.parse(`${todayIso}T12:00:00Z`) - 13 * DAY).toISOString().slice(0, 10)
  return pathDays.filter((d) => d >= from && d <= todayIso).length
}

/** Reclama un objeto del mundo: queda para siempre y da su XP una sola vez. */
export const claimWorldItem = (id: string) => {
  if (saved.items.includes(id)) return
  write({ ...saved, items: [...saved.items, id], claimed: saved.claimed.includes(`item:${id}`) ? saved.claimed : [...saved.claimed, `item:${id}`] })
}

/** Premio del baúl: monedas de Tití (sin valor real). Cada 7.º baúl es dorado y da el triple. Siempre el mismo para el mismo día. */
export function chestReward(dayIso: string, opened: number): { coins: number; golden: boolean } {
  const n = dayIso.split('-').reduce((s, p) => s + Number(p), 0)
  const golden = (opened + 1) % 7 === 0
  return { coins: (8 + (n % 8)) * (golden ? 3 : 1), golden }
}

/** Abre el baúl del día (una vez por día). Devuelve el premio, o null si ya estaba abierto. */
export const openDailyChest = (day: string): { coins: number; golden: boolean } | null => {
  if (saved.chestDay === day) return null
  const reward = chestReward(day, saved.chests)
  write({ ...saved, chestDay: day, chests: saved.chests + 1, coins: saved.coins + reward.coins, claimed: [...saved.claimed, `cofre:${day}`] })
  return reward
}

/** Cuesta cada color de techo especial, en monedas de Tití. */
export const ROOF_PRICE = 40

/** Compra un color de techo con monedas; false si no alcanzan o ya lo tienes. */
export const buyRoof = (hex: string): boolean => {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex) || saved.roofs.includes(hex) || saved.coins < ROOF_PRICE) return false
  write({ ...saved, coins: saved.coins - ROOF_PRICE, roofs: [...saved.roofs, hex], roof: hex })
  return true
}

/** Compra con monedas los ítems de avatar que aún no tiene (todo o nada). false si no alcanzan. */
export const buyWardrobe = (items: { key: string; price: number }[]): boolean => {
  const need = items.filter((i) => !saved.wardrobe.includes(i.key))
  if (need.length === 0) return true
  const total = need.reduce((n, i) => n + i.price, 0)
  if (saved.coins < total) return false
  write({ ...saved, coins: saved.coins - total, wardrobe: [...new Set([...saved.wardrobe, ...need.map((i) => i.key)])].slice(0, 120) })
  return true
}

/** Activa o apaga que los amigos de retos puedan visitar mi mundo. */
export const setShareWorld = (on: boolean) => write({ ...saved, share: on })

/** Colores de techo gratis. Los demás se compran con monedas. */
export const ROOF_FREE = ['#c4553d', '#3f51c9', '#f5b82e', '#3a78c8', '#6b7280']

/** Cambia el color del techo, solo a uno gratis o ya comprado. */
export const setRoofColor = (hex: string) => {
  if (ROOF_FREE.includes(hex) || saved.roofs.includes(hex)) write({ ...saved, roof: hex })
}

export const setItemSlot = (id: string, slot: number) => {
  if (!Number.isInteger(slot) || slot < 0 || slot > 4) return
  write({ ...saved, slots: { ...saved.slots, [id]: slot } })
}

/** Para el respaldo en la nube. */
export const exportGame = (): Saved => saved
export function importGame(s: unknown) {
  if (s && typeof s === 'object') {
    try {
      localStorage.removeItem(KEY)
      localStorage.setItem(KEY, JSON.stringify(s))
    } catch {
      /* sin almacenamiento */
    }
    saved = read()
    listeners.forEach((l) => l())
  }
}

/* ───────────── Cálculo (todo se deriva de tus datos) ───────────── */

export interface Badge {
  id: string
  title: string
  hint: string
  emoji: string
  earned: boolean
}

export interface WeeklyChallenge {
  id: string
  title: string
  hint: string
  progress: number
  target: number
  done: boolean
}

export interface GameState {
  xp: number
  level: number
  levelName: string
  /** XP dentro del nivel actual y lo que pide el siguiente */
  xpInLevel: number
  xpToNext: number
  streak: number
  bestStreak: number
  activeDays: number
  badges: Badge[]
  challenges: WeeklyChallenge[]
  weekKey: string
  lessonsDone: number
  /** Ya anotó algo hoy */
  loggedToday: boolean
  /** La racha corre peligro: lleva 2+ días y hoy aún no anota */
  streakAtRisk: boolean
  /** Escudos de racha guardados (cubren un día sin anotar) */
  shields: number
  /** Ayer no anotó pero un escudo salvó la racha: hoy hay que anotar para seguir */
  shielded: boolean
  /** Cuándo anotó por primera vez (ms), si ya lo hizo */
  firstTxAt: number | null
}

const LEVEL_NAMES = ['Novato', 'Ahorrador', 'Constante', 'Estratega', 'Inversor', 'Maestro', 'Leyenda']
const xpFor = (level: number) => 60 * (level - 1) ** 2

export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 60)) + 1
  return { level, name: LEVEL_NAMES[Math.min(LEVEL_NAMES.length - 1, Math.floor((level - 1) / 2))], inLevel: xp - xpFor(level), toNext: xpFor(level + 1) - xpFor(level) }
}

const dayKey = (ts: number) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}
const startOfDay = (ts: number) => {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
/** Lunes de la semana de `ts` */
const weekStart = (ts: number) => {
  const d = new Date(startOfDay(ts))
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

/**
 * Días seguidos anotando algo (o marcando "hoy no gasté"). Si hoy aún no has anotado, la racha de ayer sigue viva.
 * `quiet` son los días sin gasto que la persona marcó; por defecto, los guardados en este teléfono.
 */
export function streaks(txs: Tx[], now: number, quiet: number[] = saved.quiet) {
  const days = new Set([...txs.filter((t) => t.date <= now).map((t) => startOfDay(t.date)), ...quiet.filter((d) => d <= now).map(startOfDay)])
  const sorted = [...days].sort((a, z) => a - z)
  let best = 0
  let run = 0
  let shields = 0
  let prev = -Infinity
  for (const d of sorted) {
    const gap = Math.round((d - prev) / DAY)
    if (gap === 1) run++
    else if (gap === 2 && shields > 0 && run > 0) {
      // Un día sin anotar: el escudo lo cubre y la racha sigue
      shields--
      run++
    } else run = 1
    // Cada 7 días seguidos se gana un escudo (máximo 2 guardados)
    if (run > 1 && run % SHIELD_EVERY === 0) shields = Math.min(MAX_SHIELDS, shields + 1)
    best = Math.max(best, run)
    prev = d
  }
  // ¿Sigue viva hoy? Si hoy ya anotó o solo falta hoy, sí. Si ayer falló, solo con un escudo (se gasta al anotar hoy).
  const sinceLast = sorted.length ? Math.round((startOfDay(now) - prev) / DAY) : Infinity
  const shielded = sinceLast === 2 && shields > 0
  const current = sinceLast <= 1 || shielded ? run : 0
  return { current, best, activeDays: days.size, shields: shielded ? shields - 1 : shields, shielded }
}

/** Cada cuántos días seguidos de racha se gana un escudo, y cuántos se pueden guardar. */
export const SHIELD_EVERY = 7
export const MAX_SHIELDS = 2

/** % de ahorro de cada mes que tuvo ingresos (mismo cálculo que las cifras resumen). */
export function monthlyRates(txs: Tx[]) {
  const m = new Map<string, { inc: number; exp: number }>()
  for (const t of txs) {
    const d = new Date(t.date)
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const row = m.get(k) ?? { inc: 0, exp: 0 }
    if (t.type === 'expense') row.exp += t.amount
    else row.inc += t.amount
    m.set(k, row)
  }
  return [...m].filter(([, v]) => v.inc > 0).sort((a, z) => a[0].localeCompare(z[0])).map(([month, v]) => ({ month, rate: Math.round(((v.inc - v.exp) / v.inc) * 100) }))
}

interface Input {
  txs: Tx[]
  goals: Goal[]
  pockets: Pocket[]
  lessons: Record<string, number>
  claimed: string[]
  now: number
  /** Entró al piloto: Myfinance gratis de por vida */
  founder?: boolean
  /** Días sin gasto marcados por la persona */
  quiet?: number[]
}

export function computeGame({ txs, goals, pockets, lessons, claimed, now, founder = false, quiet = [] }: Input): GameState {
  const past = txs.filter((t) => t.date <= now)
  const { current, best, activeDays, shields, shielded } = streaks(past, now, quiet)
  const rates = monthlyRates(past)
  const lessonsDone = Object.keys(lessons).filter((id) => LESSONS.some((l) => l.id === id)).length
  const goalsDone = goals.filter((g) => g.target > 0 && g.saved >= g.target).length
  const emergency = [...goals.map((g) => ({ n: g.name, s: g.saved })), ...pockets.filter((p) => p.kind === 'save').map((p) => ({ n: p.name, s: p.saved ?? 0 }))].some((x) => /emergencia|imprevisto|colch[oó]n/i.test(x.n) && x.s > 0)

  const badge = (id: string, title: string, hint: string, emoji: string, earned: boolean): Badge => ({ id, title, hint, emoji, earned })
  const badges: Badge[] = [
    badge('first', 'Primer paso', 'Anota tu primer movimiento', '👣', past.length >= 1),
    badge('tx25', 'Constante', 'Anota 25 movimientos', '📒', past.length >= 25),
    badge('tx100', 'Contador', 'Anota 100 movimientos', '🧮', past.length >= 100),
    badge('streak3', 'Racha de 3', '3 días seguidos anotando', '🔥', best >= 3),
    badge('streak7', 'Semana completa', '7 días seguidos anotando', '🗓️', best >= 7),
    badge('streak30', 'Hábito de hierro', '30 días seguidos anotando', '🏆', best >= 30),
    badge('goal', 'Con rumbo', 'Crea tu primera meta', '🎯', goals.length >= 1),
    badge('goal-done', 'Meta cumplida', 'Completa una meta de ahorro', '🏁', goalsDone >= 1),
    badge('save10', 'Ahorrador', 'Cierra un mes ahorrando 10% o más', '🐷', rates.some((r) => r.rate >= 10)),
    badge('save20', 'Ahorrador pro', 'Cierra un mes ahorrando 20% o más', '💎', rates.some((r) => r.rate >= 20)),
    badge('emergency', 'Colchón', 'Guarda algo en un fondo de imprevistos', '🛟', emergency),
    badge('lessons3', 'Estudioso', 'Completa 3 lecciones', '📚', lessonsDone >= 3),
    badge('lessons-all', 'Sabelotodo', 'Completa todas las lecciones', '🎓', lessonsDone >= LESSONS.length),
    // Solo para quienes entraron al piloto; no se muestra bloqueada a los demás
    ...(founder ? [badge('founder', 'Fundador/a', 'Entraste al piloto: Myfinance gratis de por vida', '🌟', true)] : []),
  ]

  // Retos de la semana (lunes a domingo)
  const ws = weekStart(now)
  const week = past.filter((t) => t.date >= ws)
  const prevWeek = past.filter((t) => t.date >= ws - 7 * DAY && t.date < ws)
  const weekDays = new Set(week.map((t) => startOfDay(t.date)))
  const weekExpense = week.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const prevExpense = prevWeek.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const spendDays = new Set(week.filter((t) => t.type === 'expense').map((t) => startOfDay(t.date)))
  let freeDay = 0
  for (let d = ws; d < startOfDay(now); d += DAY) if (!spendDays.has(d)) freeDay = 1
  const lessonThisWeek = Object.values(lessons).filter((ts) => ts >= ws).length

  const challenges: WeeklyChallenge[] = [
    { id: 'days5', title: 'Anota 5 días', hint: 'Registra al menos un movimiento en 5 días distintos de esta semana', progress: Math.min(5, weekDays.size), target: 5, done: weekDays.size >= 5 },
    { id: 'freeday', title: 'Un día sin gastar', hint: 'Que pase un día de esta semana sin ningún gasto (anotando los demás)', progress: freeDay && weekDays.size >= 3 ? 1 : 0, target: 1, done: freeDay === 1 && weekDays.size >= 3 },
    {
      id: 'less',
      title: 'Gasta menos que la semana pasada',
      hint: prevExpense > 0 ? 'Cierra la semana gastando menos que la anterior' : 'Disponible cuando tengas una semana anterior anotada',
      progress: prevExpense > 0 ? Math.max(0, Math.min(100, Math.round((1 - weekExpense / prevExpense) * 100))) : 0,
      target: 100,
      done: prevExpense > 0 && weekExpense < prevExpense && weekDays.size >= 3 && now - ws >= 6 * DAY,
    },
    { id: 'lesson', title: 'Aprende algo nuevo', hint: 'Completa una lección esta semana', progress: Math.min(1, lessonThisWeek), target: 1, done: lessonThisWeek >= 1 },
  ]
  const weekKey = dayKey(ws)

  const xp = past.length * 5 + activeDays * 10 + badges.filter((b) => b.earned).length * 50 + goalsDone * 100 + lessonsDone * 30 + claimed.length * 25
  const lv = levelOf(xp)

  const today = startOfDay(now)
  const loggedToday = past.some((t) => startOfDay(t.date) === today) || quiet.some((d) => startOfDay(d) === today)
  const firstTxAt = past.length ? Math.min(...past.map((t) => t.date)) : null
  return { xp, level: lv.level, levelName: lv.name, xpInLevel: lv.inLevel, xpToNext: lv.toNext, streak: current, bestStreak: best, activeDays, badges, challenges, weekKey, lessonsDone, loggedToday, streakAtRisk: current >= 2 && !loggedToday, shields, shielded, firstTxAt }
}

/** El juego del usuario en vivo (undefined mientras cargan los datos). */
export function useGame(): GameState | undefined {
  const s = useSavedGame()
  const founder = useFounder()
  return useLiveQuery(async () => {
    const [txs, goals, pockets] = await Promise.all([db.transactions.toArray(), db.goals.toArray(), db.pockets.toArray()])
    return computeGame({ txs, goals, pockets, lessons: s.lessons, claimed: s.claimed, now: Date.now(), founder, quiet: s.quiet })
  }, [s, founder])
}
