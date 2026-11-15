import { collection, doc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { fs } from './firebase'

/**
 * Preguntas de un toque ("micro-encuestas"): aparecen solas en el Inicio, se contestan sin escribir y nunca obligan.
 * Cada pregunta sale una sola vez; entre una y otra pasan al menos 2 días; "Ahora no" la pospone una semana.
 */
const DAY = 86_400_000

export type PollValue = 'yes' | 'mid' | 'no'

export interface PollOption {
  value: PollValue
  label: string
}

export interface Poll {
  id: string
  question: string
  options: PollOption[]
  /** Solo se pregunta si la persona está en esta situación */
  needs?: 'debts' | 'path' | 'market'
}

const YMN: PollOption[] = [
  { value: 'yes', label: 'Sí' },
  { value: 'mid', label: 'Más o menos' },
  { value: 'no', label: 'No' },
]
const YN: PollOption[] = [YMN[0], YMN[2]]

/** En este orden se van preguntando. Los ids no se cambian: son la clave de las respuestas. */
export const POLLS: Poll[] = [
  { id: 'helps', question: '¿Myfinance te ha ayudado a entender mejor tu plata?', options: YMN },
  { id: 'easy', question: '¿Te resulta fácil anotar tus gastos?', options: YMN },
  { id: 'recommend', question: '¿Se la recomendarías a un amigo?', options: YN },
  { id: 'titi', question: '¿Te gusta Tití, la mascota?', options: YMN },
  { id: 'path', question: '¿Te sirve la ruta de cada día?', options: YMN, needs: 'path' },
  { id: 'debts', question: '¿Te sirve saber cuánto apartar para tus deudas?', options: YMN, needs: 'debts' },
  { id: 'emails', question: '¿Te gustan los correos con gráficos que te mandamos?', options: YMN },
  { id: 'market', question: '¿Te sirve ver el dólar y las ideas de "Mercado hoy" en el Inicio?', options: YMN, needs: 'market' },
]

export interface PollState {
  /** Preguntas ya contestadas */
  answered: string[]
  /** Pregunta → cuándo se pospuso y cuántas veces */
  snoozed: Record<string, { at: number; times: number }>
  /** Última vez que se mostró o contestó una pregunta (ms) */
  last: number
}

export interface PollContext {
  now: number
  /** Días distintos en que la persona ha usado la app */
  activeDays: number
  firstTxAt: number | null
  hasDebts: boolean
  pathDays: number
  /** Veces que abrió la tarjeta "Mercado hoy" (solo se le pregunta a quien la usó) */
  marketOpens?: number
}

export const EMPTY_STATE: PollState = { answered: [], snoozed: {}, last: 0 }
/** Mínimo entre una pregunta y la siguiente. */
export const POLL_GAP = 2 * DAY
/** Cuánto se espera después de "Ahora no", y cuántas veces se insiste antes de dejarla. */
export const SNOOZE_FOR = 7 * DAY
export const MAX_SNOOZES = 2

/**
 * ¿Qué pregunta toca ahora? null si no toca ninguna. No molesta a quien lleva pocos días, ni dos preguntas seguidas,
 * ni insiste con la que se pospuso.
 */
export function nextPoll(state: PollState, ctx: PollContext): Poll | null {
  if (ctx.activeDays < 3 || ctx.firstTxAt === null || ctx.now - ctx.firstTxAt < 2 * DAY) return null
  if (ctx.now - state.last < POLL_GAP) return null
  return (
    POLLS.find((p) => {
      if (state.answered.includes(p.id)) return false
      const s = state.snoozed[p.id]
      if (s && (s.times >= MAX_SNOOZES || ctx.now - s.at < SNOOZE_FOR)) return false
      if (p.needs === 'debts' && !ctx.hasDebts) return false
      if (p.needs === 'path' && ctx.pathDays < 2) return false
      if (p.needs === 'market' && (ctx.marketOpens ?? 0) < 2) return false
      return true
    }) ?? null
  )
}

/* ───────────── Lo que se guarda en el teléfono y en la nube ───────────── */

const KEY = 'myfinance:polls'

export function readPollState(): PollState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<PollState> | null
    if (!raw) return { ...EMPTY_STATE }
    return {
      answered: Array.isArray(raw.answered) ? raw.answered.filter((x): x is string => typeof x === 'string') : [],
      snoozed: raw.snoozed && typeof raw.snoozed === 'object' ? raw.snoozed : {},
      last: typeof raw.last === 'number' ? raw.last : 0,
    }
  } catch {
    return { ...EMPTY_STATE }
  }
}

export function writePollState(s: PollState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* sin almacenamiento */
  }
}

export const withAnswered = (s: PollState, id: string, now: number): PollState => ({ ...s, answered: s.answered.includes(id) ? s.answered : [...s.answered, id], last: now })
export const withSnooze = (s: PollState, id: string, now: number): PollState => ({ ...s, snoozed: { ...s.snoozed, [id]: { at: now, times: (s.snoozed[id]?.times ?? 0) + 1 } }, last: now })

/** Guarda la respuesta (una sola por pregunta y persona). Las reglas exigen que el id sea "uid_pregunta". */
export async function sendPollAnswer(uid: string, poll: string, value: PollValue) {
  await setDoc(doc(fs, 'polls', `${uid}_${poll}`), { uid, poll, value, at: serverTimestamp() })
}

/** Las preguntas que esta persona ya contestó en otro celular o antes de reinstalar. */
export async function fetchAnswered(uid: string): Promise<string[]> {
  const snap = await getDocs(query(collection(fs, 'polls'), where('uid', '==', uid)))
  return snap.docs.map((d) => String(d.data().poll))
}
