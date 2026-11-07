import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { FEATURE_LABEL, setSignal, useSignals, type Feature } from '../lib/listen'
import { useSession } from '../lib/session'

/** Dos pulgares: "¿Te sirvió esto?". Le dice al equipo qué funciones valen la pena y cuáles hay que mejorar. */
export function Helpful({ feature }: { feature: Feature }) {
  const { uid } = useSession()
  const signals = useSignals(uid)
  const mine = signals[feature] ?? 0

  const press = (v: 1 | -1) => void setSignal(uid, feature, mine === v ? 0 : v).catch(() => undefined)
  const btn = (v: 1 | -1, on: boolean) => `flex size-9 items-center justify-center rounded-full border transition-transform active:scale-90 ${on ? (v === 1 ? 'border-income bg-income/15 text-income' : 'border-expense bg-expense/15 text-expense') : 'border-line bg-surface text-muted'}`

  return (
    <div className="flex items-center justify-center gap-3 py-1" role="group" aria-label={`¿Te sirvió ${FEATURE_LABEL[feature]}?`}>
      <span className="text-xs text-muted">¿Te sirvió esto?</span>
      <button aria-label="Sí me sirvió" aria-pressed={mine === 1} onClick={() => press(1)} className={btn(1, mine === 1)}>
        <ThumbsUp size={16} />
      </button>
      <button aria-label="No me sirvió" aria-pressed={mine === -1} onClick={() => press(-1)} className={btn(-1, mine === -1)}>
        <ThumbsDown size={16} />
      </button>
    </div>
  )
}
