import { BarChart3, BookOpen, Check, Moon, PencilLine, Target, Zap, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PathCelebration } from './PathCelebration'
import { todayIso } from '../lib/clock'
import { dailyPath, nextStep, type PathStepId } from '../lib/dailyPath'
import { useFeatures } from '../lib/features'
import { claimPathReward, markQuietDay, markReviewed, PATH_COINS, useGame, useSavedGame } from '../lib/game'

const CELEBRATED = 'myfinance:path-celebrated'
const readCelebrated = () => {
  try {
    return localStorage.getItem(CELEBRATED) ?? ''
  } catch {
    return ''
  }
}
const writeCelebrated = (day: string) => {
  try {
    localStorage.setItem(CELEBRATED, day)
  } catch {
    /* sin almacenamiento */
  }
}

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** "Tu ruta de hoy": tres pasos cortos con un solo botón. Al completar los tres hay un premio pequeño. */
export function DailyPathCard() {
  const game = useGame()
  const saved = useSavedGame()
  const { on } = useFeatures()
  const day = todayIso()
  const steps = dailyPath({ loggedToday: !!game?.loggedToday, reviewedToday: saved.reviewDay === day, lessons: saved.lessons, todayStart: startOfToday(), hasBudget: on.budget, hasGoals: on.goals, day, predictedToday: saved.predictDay === day && saved.predictAmount > 0, duelToday: saved.duelDay === day })
  const next = nextStep(steps)
  const doneCount = steps.filter((s) => s.done).length

  // Se celebra una sola vez por día: cuando el premio ya se cobró y todavía no se mostró la fiesta
  const [celebratedDay, setCelebratedDay] = useState(() => readCelebrated())
  const celebrate = saved.pathDay === day && celebratedDay !== day
  const close = () => {
    writeCelebrated(day)
    setCelebratedDay(day)
  }

  // Al completar los tres pasos se cobra el premio del día (una sola vez)
  useEffect(() => {
    if (game && !next) claimPathReward(day)
  }, [game, next, day])

  if (!game || game.firstTxAt === null) return null

  if (!next) {
    return (
      <section className="rise t-bar flex items-center gap-3 p-3.5" aria-label="Tu ruta de hoy">
        {celebrate && <PathCelebration streak={game.streak} onClose={close} />}
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-income text-bg">
          <Check size={20} strokeWidth={3} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-bold leading-tight">¡Ruta de hoy completa!</span>
          <span className="block text-xs text-muted">{saved.pathDay === day ? `+${PATH_COINS} monedas de Tití y XP. ` : ''}Nos vemos mañana.</span>
        </span>
      </section>
    )
  }

  return (
    <section className="rise t-ink p-4" aria-label="Tus 3 misiones de hoy">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold">Tus 3 misiones de hoy</h2>
        <span className="tabular text-sm font-semibold text-muted">{doneCount} de 3</span>
      </div>
      <div className="mt-2 flex gap-1.5" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={3} aria-label="Desafíos completados">
        {steps.map((s) => (
          <span key={s.id} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${s.done ? 'bg-income' : 'bg-elevated'}`} />
        ))}
      </div>
      <ol className="mt-3 grid grid-cols-3 gap-2.5">
        {steps.map((s) => {
          const Icon = STEP_ICON[s.id]
          const current = s === next
          return (
            <li key={s.id}>
              <Link
                to={s.to}
                onClick={() => s.id === 'review' && markReviewed(day)}
                aria-label={`${s.title}: ${s.done ? 'hecho' : s.hint}`}
                className={`flex h-full flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-transform active:scale-95 ${s.done ? 'border-income/40 bg-income/10' : current ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}
              >
                <span className={`flex size-12 items-center justify-center rounded-full border-[3px] ${s.done ? 'border-income bg-income text-bg' : current ? 'border-brand text-brand-soft' : 'border-line text-muted'}`}>
                  {s.done ? <Check size={24} strokeWidth={3} /> : <Icon size={22} strokeWidth={2} />}
                </span>
                <span className={`text-xs leading-tight ${s.done ? 'font-semibold text-ink' : current ? 'font-semibold text-ink' : 'text-muted'}`}>{s.title}</span>
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-sm text-muted">{next.hint}</p>
      <div className="mt-3 flex items-center gap-3">
        <Link to={next.to} onClick={() => next.id === 'review' && markReviewed(day)} className="flex-1 rounded-full bg-brand py-3 text-center text-sm font-bold text-white active:scale-[0.98]">
          Continuar
        </Link>
        {next.id === 'log' && (
          <button onClick={() => markQuietDay()} className="flex min-h-11 shrink-0 items-center gap-1.5 text-xs font-semibold text-brand-soft">
            <Moon size={14} /> Hoy no gasté
          </button>
        )}
      </div>
    </section>
  )
}

const STEP_ICON: Record<PathStepId, LucideIcon> = { log: PencilLine, review: BarChart3, lesson: BookOpen, predict: Target, duel: Zap }
