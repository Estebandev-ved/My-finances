import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { nowMs } from '../lib/clock'
import { fetchAnswered, nextPoll, readPollState, sendPollAnswer, withAnswered, withSnooze, writePollState, type PollValue } from '../lib/microPolls'
import { marketOpens } from '../lib/marketToday'
import { INVITE_URL, inviteMessage, shareText } from '../lib/share'
import { useSession } from '../lib/session'
import { Avatar } from './Character'

/** Color de cada respuesta: verde para el sí, ámbar para el medio y terracota para el no (sin rojo de alarma). */
const TONE: Record<PollValue, string> = {
  yes: 'bg-income text-bg',
  mid: 'bg-warn text-bg',
  no: 'bg-expense/85 text-bg',
}

/**
 * Una pregunta de un toque que aparece sola en el Inicio. Nunca obliga: "Ahora no" la esconde. Al contestar, da las
 * gracias y, según la respuesta, deja a mano dejar una reseña, invitar a un amigo o contar qué mejorar.
 */
export function MicroPoll({ activeDays, firstTxAt, hasDebts, pathDays, level, streak }: { activeDays: number; firstTxAt: number | null; hasDebts: boolean; pathDays: number; level: number; streak: number }) {
  const { uid } = useSession()
  const [state, setState] = useState(readPollState)
  const [done, setDone] = useState<{ poll: string; value: PollValue } | null>(null)
  const poll = nextPoll(state, { now: nowMs(), activeDays, firstTxAt, hasDebts, pathDays, marketOpens: marketOpens() })

  // Si ya contestó en otro celular (o antes de reinstalar), no se le repite
  useEffect(() => {
    fetchAnswered(uid)
      .then((ids) => {
        setState((s) => {
          const missing = ids.filter((id) => !s.answered.includes(id))
          if (!missing.length) return s
          const next = { ...s, answered: [...s.answered, ...missing] }
          writePollState(next)
          return next
        })
      })
      .catch(() => undefined)
  }, [uid])

  if (done) {
    const positive = done.value === 'yes'
    return (
      <section className="rise t-bar p-3.5" aria-live="polite">
        <div className="flex items-center gap-3">
          <Avatar name="rufo" size={44} mood={positive ? 'celebrate' : 'happy'} />
          <p className="min-w-0 flex-1 text-sm font-semibold leading-snug">{positive ? '¡Gracias! Nos alegra un montón.' : '¡Gracias por decirlo! Nos sirve para mejorar.'}</p>
          <button onClick={() => setDone(null)} className="min-h-11 shrink-0 px-2 text-xs text-muted">
            Cerrar
          </button>
        </div>
        {positive && (done.poll === 'recommend' || done.poll === 'helps') && (
          <div className="mt-2 flex flex-wrap gap-2">
            <Link to="/mas/resena" className="min-h-11 rounded-full bg-brand px-4 py-2.5 text-sm font-bold text-white active:scale-95">
              Dejar mi reseña
            </Link>
            <button onClick={() => void shareText(inviteMessage(level, streak), INVITE_URL)} className="min-h-11 rounded-full border border-line px-4 py-2.5 text-sm font-semibold active:bg-elevated">
              Invitar a un amigo
            </button>
          </div>
        )}
        {!positive && (
          <Link to="/mas/ayuda" className="mt-2 flex min-h-11 items-center text-sm font-semibold text-brand-soft">
            Cuéntanos qué mejorarías →
          </Link>
        )}
      </section>
    )
  }

  if (!poll) return null

  const answer = (value: PollValue) => {
    const next = withAnswered(state, poll.id, nowMs())
    writePollState(next)
    setState(next)
    setDone({ poll: poll.id, value })
    void sendPollAnswer(uid, poll.id, value).catch(() => undefined)
  }
  const later = () => {
    const next = withSnooze(state, poll.id, nowMs())
    writePollState(next)
    setState(next)
  }

  return (
    <section className="rise t-bar p-3.5" aria-label="Una pregunta rápida">
      <div className="flex items-start gap-3">
        <Avatar name="rufo" size={44} mood="thinking" />
        <p className="min-w-0 flex-1 text-sm font-semibold leading-snug">{poll.question}</p>
      </div>
      <div className="mt-3 flex gap-2" role="group" aria-label="Tu respuesta">
        {poll.options.map((o) => (
          <button key={o.value} onClick={() => answer(o.value)} className={`min-h-12 flex-1 rounded-2xl px-2 text-sm font-bold transition-transform active:scale-95 ${TONE[o.value]}`}>
            {o.label}
          </button>
        ))}
      </div>
      <button onClick={later} className="mt-1 flex min-h-11 w-full items-center justify-center text-xs text-muted">
        Ahora no
      </button>
    </section>
  )
}
