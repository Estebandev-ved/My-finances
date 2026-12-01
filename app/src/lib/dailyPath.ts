import { LESSONS } from './lessons'

export type PathStepId = 'log' | 'review' | 'lesson' | 'predict' | 'duel'

export interface PathStep {
  id: PathStepId
  title: string
  hint: string
  done: boolean
  /** Dónde se hace este paso */
  to: string
}

export interface PathInput {
  /** Hoy ya anotó un movimiento o marcó "hoy no gasté" */
  loggedToday: boolean
  /** Hoy ya miró cómo va */
  reviewedToday: boolean
  /** Lecciones terminadas: id → cuándo */
  lessons: Record<string, number>
  /** Inicio de hoy (ms) */
  todayStart: number
  /** Qué pantalla sirve para "mirar cómo vas", según lo que la persona usa */
  hasBudget: boolean
  hasGoals: boolean
  /** Hoy (AAAA-MM-DD). Si viene, las dos misiones de abajo rotan cada día; si no, siempre son "mira cómo vas" y "aprende algo". */
  day?: string
  /** Hoy ya hizo su predicción de gasto */
  predictedToday?: boolean
  /** Hoy ya jugó el duelo relámpago */
  duelToday?: boolean
}

/** La próxima lección sin hacer (null si ya hizo todas). */
export const nextLesson = (lessons: Record<string, number>) => LESSONS.find((l) => !lessons[l.id]) ?? null

const ROTATION: PathStepId[] = ['review', 'predict', 'duel', 'lesson']

/** Las dos misiones variables del día: dos consecutivas de la rotación, según el día (siempre las mismas para el mismo día). */
export function rotatingIds(day: string): [PathStepId, PathStepId] {
  const n = Math.floor(Date.parse(`${day}T12:00:00Z`) / 86_400_000)
  const i = ((n % ROTATION.length) + ROTATION.length) % ROTATION.length
  return [ROTATION[i], ROTATION[(i + 1) % ROTATION.length]]
}

/**
 * Las 3 misiones de hoy: anotar tu día (siempre) y dos que rotan entre mirar cómo vas, predecir tu gasto,
 * el duelo relámpago y una lección corta. Si ya hizo todas las lecciones, esa misión cuenta como hecha (no se le deja trabado).
 */
export function dailyPath(i: PathInput): PathStep[] {
  const next = nextLesson(i.lessons)
  const lessonToday = Object.values(i.lessons).some((ts) => ts >= i.todayStart)
  const all: Record<PathStepId, PathStep> = {
    log: { id: 'log', title: 'Anota tu día', hint: 'Un movimiento, o "hoy no gasté"', done: i.loggedToday, to: '/nuevo' },
    review: { id: 'review', title: 'Mira cómo vas', hint: i.hasBudget ? 'Tus bolsillos de gasto' : i.hasGoals ? 'Tus metas' : 'Tus movimientos', done: i.reviewedToday, to: i.hasBudget ? '/mas/presupuesto' : i.hasGoals ? '/mas/metas' : '/movimientos' },
    lesson: { id: 'lesson', title: 'Aprende algo', hint: next ? `${next.title} · ${next.minutes} min` : 'Ya hiciste todas las lecciones', done: lessonToday || !next, to: next ? `/mas/logros?leccion=${next.id}` : '/mas/logros' },
    predict: { id: 'predict', title: '¿Cuánto gastarás hoy?', hint: 'Predice y compárate en la noche', done: !!i.predictedToday, to: '/mapa/prediccion' },
    duel: { id: 'duel', title: 'Duelo relámpago', hint: '5 preguntas: ¿cuál cuesta más?', done: !!i.duelToday, to: '/mapa/duelo' },
  }
  const [a, b] = i.day ? rotatingIds(i.day) : (['review', 'lesson'] as const)
  return [all.log, all[a], all[b]]
}

/** El siguiente paso pendiente (undefined si ya hizo los tres). */
export const nextStep = (steps: PathStep[]) => steps.find((s) => !s.done)

/* ───────────── Semana y jefe del domingo ───────────── */

const DAY_MS = 86_400_000
const isoAdd = (iso: string, days: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)

/** Los 7 días (lunes a domingo) de la semana que contiene `day`. */
export function weekDays(day: string): string[] {
  const dow = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7
  const monday = isoAdd(day, -dow)
  return Array.from({ length: 7 }, (_, k) => isoAdd(monday, k))
}

/** Días de la semana de `day` en que completó las 3 misiones. */
export const weekDone = (pathDays: string[], day: string) => weekDays(day).filter((d) => pathDays.includes(d)).length

/** Para derrotar al jefe del domingo hay que completar al menos 5 de los 7 días. */
export const BOSS_NEED = 5
export const bossKey = (day: string) => `jefe:${weekDays(day)[0]}`
