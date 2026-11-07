import { MessageSquareHeart } from 'lucide-react'
import { useState } from 'react'
import { sendSurvey, snoozeSurvey, surveyDone, surveySnoozed } from '../lib/survey'
import { useSession } from '../lib/session'
import { Sheet } from './Sheet'
import { nowMs } from '../lib/clock'
import { Glyph } from './Glyph'

const FACES = ['😕', '🙁', '😐', '🙂', '🤩']

/** Encuesta corta del piloto: ¿la app cambió cómo manejas tu plata? Sale una sola vez, tras unas semanas de uso. */
export function SurveyCard({ firstTxAt, activeDays }: { firstTxAt: number | null; activeDays: number }) {
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(() => surveyDone() || surveySnoozed())
  const ready = firstTxAt !== null && nowMs() - firstTxAt >= 21 * 86_400_000 && activeDays >= 7

  if (hidden || !ready) return null
  return (
    <>
      <section className="rise t-bar flex items-center gap-3 p-3.5">
        <MessageSquareHeart size={22} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-tight">¿Cómo te ha ido con Myfinance?</span>
          <span className="block text-xs text-muted">Son 3 preguntas y nos ayudas a mejorar la app.</span>
        </span>
        <button onClick={() => setOpen(true)} className="shrink-0 rounded-full bg-brand px-3.5 py-2 text-xs font-bold text-white active:scale-95">
          Responder
        </button>
        <button
          aria-label="Ahora no"
          onClick={() => {
            snoozeSurvey()
            setHidden(true)
          }}
          className="shrink-0 text-xs text-muted"
        >
          Luego
        </button>
      </section>
      {open && <SurveySheet onClose={() => setOpen(false)} onSent={() => setHidden(true)} />}
    </>
  )
}

function Scale({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="mt-2 flex justify-between gap-1.5">
      {FACES.map((f, i) => (
        <button key={f} role="radio" aria-checked={value === i + 1} aria-label={`${i + 1} de 5`} onClick={() => onChange(i + 1)} className={`flex-1 rounded-xl border py-2.5 text-2xl transition-transform ${value === i + 1 ? 'scale-105 border-brand bg-brand/15' : 'border-line bg-surface opacity-70'}`}>
          <Glyph k={f} size={26} className="mx-auto" />
        </button>
      ))}
    </div>
  )
}

function SurveySheet({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const session = useSession()
  const [changed, setChanged] = useState(0)
  const [useful, setUseful] = useState(0)
  const [wish, setWish] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      await sendSurvey(session.uid, session.name, { changed, useful, wish })
      onSent()
      onClose()
    } catch {
      setError('No se pudo enviar. Revisa tu conexión.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Tu opinión" onClose={onClose}>
      <p className="text-sm font-semibold">¿Cambió la forma en que manejas tu plata?</p>
      <Scale value={changed} onChange={setChanged} label="Cambió cómo manejo mi plata" />
      <p className="mt-4 text-sm font-semibold">¿Qué tan útil te ha sido la app?</p>
      <Scale value={useful} onChange={setUseful} label="Utilidad de la app" />
      <label htmlFor="wish" className="mt-4 block text-sm font-semibold">
        ¿Qué le agregarías o cambiarías? <span className="font-normal text-muted">(opcional)</span>
      </label>
      <textarea id="wish" value={wish} onChange={(e) => setWish(e.target.value.slice(0, 500))} rows={3} placeholder="Lo que sea, sin pena" className="mt-1 w-full resize-none rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />
      {error && (
        <p role="alert" className="mt-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void send()} disabled={!changed || !useful || busy} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        {busy ? 'Enviando…' : 'Enviar'}
      </button>
      <p className="mt-2 text-xs text-muted">Solo la ve el admin del grupo. Gracias por ayudarnos a construir esto.</p>
    </Sheet>
  )
}
