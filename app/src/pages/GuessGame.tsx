import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Helpful } from '../components/Helpful'
import { SubPage } from '../components/SubPage'
import { LoadingScene } from '../components/LoadingScene'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { claimChallenges, useGame } from '../lib/game'
import { feel } from '../lib/feel'
import { buildWrapped } from '../lib/wrapped'

const KEY = 'myfinance:guess'

interface Result {
  week: string
  category: string
  guess: number
  actual: number
  score: number
}

function readResult(): Result | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Result | null
  } catch {
    return null
  }
}

const verdict = (score: number) => (score >= 90 ? '¡Casi exacto! Conoces tu plata como nadie.' : score >= 70 ? 'Muy cerca. Vas bien encaminado.' : score >= 40 ? 'Más o menos. Revisa tus gastos más seguido.' : 'Te falta mirar más tu plata. ¡Pero para eso estamos!')

/** Mini juego semanal: adivina cuánto gastaste en tu categoría principal y mira qué tan bien conoces tu plata. */
export function GuessGamePage() {
  const game = useGame()
  const data = useLiveQuery(async () => {
    const [txs, businesses] = await Promise.all([db.transactions.toArray(), db.businesses.toArray()])
    return buildWrapped(
      txs,
      businesses.map((b) => b.name),
    )
  })
  const [result, setResult] = useState<Result | null>(readResult)
  const [guess, setGuess] = useState('')
  const n = Number(guess.replace(/\D/g, '') || 0)

  if (!data || !game) {
    return (
      <SubPage title="Adivina tu gasto">
        <LoadingScene kind="count" label="Preparando el juego…" />
      </SubPage>
    )
  }

  const top = data.topCats[0]
  const played = result && result.week === game.weekKey ? result : null

  const submit = () => {
    if (!top || n <= 0) return
    const score = Math.max(0, Math.round(100 - (Math.abs(n - top.amount) / Math.max(top.amount, 1)) * 100))
    const r: Result = { week: game.weekKey, category: top.name, guess: n, actual: top.amount, score }
    try {
      localStorage.setItem(KEY, JSON.stringify(r))
    } catch {
      /* sin almacenamiento */
    }
    setResult(r)
    claimChallenges([`${game.weekKey}:guess`])
    if (score >= 70) feel.win()
    else feel.coin()
  }

  return (
    <SubPage title="Adivina tu gasto">
      {played ? (
        <section className="rise rounded-3xl border border-brand/25 p-5 text-center hero-card">
          <p className="text-sm text-muted">En {played.category} esta semana gastaste</p>
          <p className="tabular pop mt-1 font-display text-4xl font-bold">{formatCop(played.actual)}</p>
          <p className="mt-2 text-sm text-muted">Tú dijiste {formatCop(played.guess)}</p>
          <p className="tabular mt-4 font-display text-5xl font-bold text-brand-soft">{played.score}%</p>
          <p className="mt-2 text-sm">{verdict(played.score)}</p>
          <p className="mt-4 text-[11px] text-muted">+25 XP por jugar. La semana que viene hay otra ronda.</p>
        </section>
      ) : !top ? (
        <p className="rise rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Anota algunos gastos esta semana y vuelve: el juego usa tu categoría que más pesa.</p>
      ) : (
        <section className="rise rounded-3xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">Sin mirar la app…</p>
          <p className="mt-1 font-display text-xl font-bold leading-tight">¿Cuánto crees que gastaste en <span className="text-brand-soft">{top.name}</span> en los últimos 7 días?</p>
          <input
            value={n ? formatCop(n) : ''}
            onChange={(e) => setGuess(e.target.value.slice(0, 12))}
            inputMode="numeric"
            placeholder="$ 0"
            aria-label="Tu respuesta"
            className="tabular mt-4 w-full rounded-xl border border-line bg-elevated px-4 py-3 text-center font-display text-2xl outline-none placeholder:text-muted focus:border-brand"
          />
          <button onClick={submit} disabled={n <= 0} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted active:scale-[0.98]">
            Revelar
          </button>
        </section>
      )}
      <Helpful feature="game" />
      <p className="text-center text-[11px] text-muted">Conocer cuánto gastas es el primer paso para gastar mejor.</p>
    </SubPage>
  )
}
