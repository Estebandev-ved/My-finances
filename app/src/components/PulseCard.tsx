import { MessageCircleHeart } from 'lucide-react'
import { useState } from 'react'
import { pulseDue, sendPulse, snoozePulse } from '../lib/listen'
import { surveyDone, surveySnoozed } from '../lib/survey'
import { useSession } from '../lib/session'
import { Sheet } from './Sheet'
import { nowMs } from '../lib/clock'

/**
 * Pulso mensual: ¿qué tan probable es que le recomiendes Myfinance a un amigo (0 a 10)? y por qué.
 * Sale una vez al mes a quien ya lleva un tiempo usándola; el equipo ve cómo evoluciona.
 */
export function PulseCard({ activeDays, firstTxAt }: { activeDays: number; firstTxAt: number | null }) {
  const [hidden, setHidden] = useState(() => !pulseDue())
  const [open, setOpen] = useState(false)
  const ready = firstTxAt !== null && nowMs() - firstTxAt >= 14 * 86_400_000 && activeDays >= 5
  // Si toca la encuesta de las 3 semanas, el pulso espera: no se pregunta todo a la vez
  const surveyPending = firstTxAt !== null && nowMs() - firstTxAt >= 21 * 86_400_000 && activeDays >= 7 && !surveyDone() && !surveySnoozed()
  if (hidden || !ready || surveyPending) return null

  return (
    <>
      <section className="rise t-bar flex items-center gap-3 p-3.5">
        <MessageCircleHeart size={22} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-tight">Una pregunta rápida</span>
          <span className="block text-xs text-muted">Tu opinión de este mes, en 10 segundos.</span>
        </span>
        <button onClick={() => setOpen(true)} className="shrink-0 rounded-full bg-brand px-3.5 py-2 text-xs font-bold text-white active:scale-95">
          Responder
        </button>
        <button
          onClick={() => {
            snoozePulse()
            setHidden(true)
          }}
          className="shrink-0 text-xs text-muted"
        >
          Luego
        </button>
      </section>
      {open && <PulseSheet onClose={() => setOpen(false)} onSent={() => setHidden(true)} />}
    </>
  )
}

function PulseSheet({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const session = useSession()
  const [nps, setNps] = useState<number | null>(null)
  const [why, setWhy] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async () => {
    if (nps === null) return
    setBusy(true)
    setError('')
    try {
      await sendPulse(session.uid, session.name, nps, why)
      onSent()
      onClose()
    } catch {
      setError('No se pudo enviar. Revisa tu conexión.')
      setBusy(false)
    }
  }

  const follow = nps === null ? '' : nps >= 9 ? '¿Qué es lo que más te gusta?' : nps >= 7 ? '¿Qué le faltaría para ser un 10?' : '¿Qué te ha fallado o qué no te sirve?'

  return (
    <Sheet title="Tu opinión de este mes" onClose={onClose}>
      <p className="text-sm font-semibold">¿Qué tan probable es que le recomiendes Myfinance a un amigo?</p>
      <div className="mt-3 grid grid-cols-11 gap-1" role="radiogroup" aria-label="De 0 a 10">
        {Array.from({ length: 11 }, (_, i) => (
          <button key={i} role="radio" aria-checked={nps === i} onClick={() => setNps(i)} className={`tabular rounded-lg border py-2.5 text-xs font-bold transition-colors ${nps === i ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-muted'}`}>
            {i}
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>Nada probable</span>
        <span>Muy probable</span>
      </div>

      {nps !== null && (
        <>
          <label htmlFor="pulse-why" className="mt-4 block text-sm font-semibold">
            {follow} <span className="font-normal text-muted">(opcional)</span>
          </label>
          <textarea id="pulse-why" value={why} onChange={(e) => setWhy(e.target.value.slice(0, 300))} rows={3} className="mt-1 w-full resize-none rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none focus:border-brand" />
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void send()} disabled={nps === null || busy} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        {busy ? 'Enviando…' : 'Enviar'}
      </button>
      <p className="mt-2 text-xs text-muted">Solo la ve el equipo de Myfinance. Te la preguntamos una vez al mes.</p>
    </Sheet>
  )
}
