import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SubPage } from '../components/SubPage'
import { Titi } from '../components/Titi'
import { todayIso } from '../lib/clock'
import { DUEL_LENGTH, duelOfDay, duelVerdict } from '../lib/duel'
import { markDuel } from '../lib/game'

/** Duelo relámpago: 5 preguntas de "¿cuál cuesta más?". Jugarlo completa la misión del día. */
export function DuelPage() {
  const day = todayIso()
  const questions = useMemo(() => duelOfDay(day), [day])
  const [i, setI] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<'a' | 'b' | null>(null)

  const done = i >= DUEL_LENGTH
  const q = questions[i]

  const pick = (side: 'a' | 'b') => {
    if (picked) return
    setPicked(side)
    if (side === q.answer) setScore((s) => s + 1)
  }
  const next = () => {
    const last = i + 1 >= DUEL_LENGTH
    setPicked(null)
    setI((n) => n + 1)
    if (last) markDuel(day)
  }

  if (done) {
    return (
      <SubPage title="Duelo relámpago" back="/mapa">
        <section className="t-ink rise flex flex-col items-center p-6 text-center">
          <Titi mood={score >= 3 ? 'celebrate' : 'happy'} size={96} />
          <p className="tabular mt-3 font-display text-5xl font-bold text-brand-soft">
            {score}/{DUEL_LENGTH}
          </p>
          <p className="mt-2 text-sm">{duelVerdict(score)}</p>
          <p className="mt-1 text-xs text-muted">Misión cumplida. Mañana hay preguntas nuevas.</p>
          <Link to="/mapa" className="mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand font-semibold text-white active:scale-[0.98]">
            Volver al mapa
          </Link>
        </section>
      </SubPage>
    )
  }

  const btn = (side: 'a' | 'b', text: string) => {
    const right = picked && side === q.answer
    const wrong = picked === side && side !== q.answer
    return (
      <button
        type="button"
        onClick={() => pick(side)}
        disabled={!!picked}
        className={`min-h-20 w-full rounded-2xl border-2 p-4 text-left text-base font-semibold transition-colors ${right ? 'border-income bg-income/15' : wrong ? 'border-expense bg-expense/15' : 'border-line bg-surface active:bg-elevated'}`}
      >
        {text}
      </button>
    )
  }

  return (
    <SubPage title="Duelo relámpago" back="/mapa">
      <p className="tabular text-sm text-muted">
        Pregunta {i + 1} de {DUEL_LENGTH}
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-elevated" aria-hidden="true">
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(i / DUEL_LENGTH) * 100}%` }} />
      </div>
      <h2 className="font-display text-xl font-bold">¿Cuál cuesta más?</h2>
      <div className="space-y-3">
        {btn('a', q.a)}
        {btn('b', q.b)}
      </div>
      {picked && (
        <div className="rise space-y-3" role="status">
          <p className={`text-sm font-semibold ${picked === q.answer ? 'text-income' : 'text-expense'}`}>{picked === q.answer ? '¡Bien!' : `Era: ${q.answer === 'a' ? q.a : q.b}`}</p>
          <button type="button" onClick={next} className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand font-semibold text-white active:scale-[0.98]">
            {i + 1 >= DUEL_LENGTH ? 'Ver resultado' : 'Siguiente'}
          </button>
        </div>
      )}
    </SubPage>
  )
}
