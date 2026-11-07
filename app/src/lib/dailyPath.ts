import { LESSONS } from './lessons'

export type PathStepId = 'log' | 'review' | 'lesson'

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
}

/** La próxima lección sin hacer (null si ya hizo todas). */
export const nextLesson = (lessons: Record<string, number>) => LESSONS.find((l) => !lessons[l.id]) ?? null

/**
 * Los 3 pasos de la ruta de hoy: anotar tu día, mirar cómo vas y una lección corta.
 * Si ya hizo todas las lecciones, ese paso cuenta como hecho (no se le deja trabado).
 */
export function dailyPath(i: PathInput): PathStep[] {
  const next = nextLesson(i.lessons)
  const lessonToday = Object.values(i.lessons).some((ts) => ts >= i.todayStart)
  return [
    { id: 'log', title: 'Anota tu día', hint: 'Un movimiento, o "hoy no gasté"', done: i.loggedToday, to: '/nuevo' },
    { id: 'review', title: 'Mira cómo vas', hint: i.hasBudget ? 'Tus bolsillos de gasto' : i.hasGoals ? 'Tus metas' : 'Tus movimientos', done: i.reviewedToday, to: i.hasBudget ? '/mas/presupuesto' : i.hasGoals ? '/mas/metas' : '/movimientos' },
    { id: 'lesson', title: 'Aprende algo', hint: next ? `${next.title} · ${next.minutes} min` : 'Ya hiciste todas las lecciones', done: lessonToday || !next, to: next ? `/mas/logros?leccion=${next.id}` : '/mas/logros' },
  ]
}

/** El siguiente paso pendiente (undefined si ya hizo los tres). */
export const nextStep = (steps: PathStep[]) => steps.find((s) => !s.done)
