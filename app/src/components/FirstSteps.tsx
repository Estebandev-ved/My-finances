import { Check, ChevronRight, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

const KEY = 'myfinance:first-steps-hidden'

const hidden = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Camino corto para las primeras sesiones: tres cosas que hacen que la app empiece a servir. Se esconde sola al terminar. */
export function FirstSteps({ hasBalance, txCount, goalCount }: { hasBalance: boolean; txCount: number; goalCount: number }) {
  const [gone, setGone] = useState(hidden)
  const steps = [
    { done: hasBalance, label: 'Ponle saldo a tus cuentas', hint: 'Así tu patrimonio es real', to: '/ahorro' },
    { done: txCount > 0, label: 'Anota tu primer gasto', hint: 'Toma 5 segundos', to: '/nuevo' },
    { done: goalCount > 0, label: 'Crea tu primera meta', hint: 'Ahorrar con un porqué funciona más', to: '/mas/metas' },
  ]
  const doneCount = steps.filter((s) => s.done).length
  if (gone || doneCount === steps.length) return null

  const hide = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      /* sin almacenamiento */
    }
    setGone(true)
  }

  return (
    <section className="rise t-ink-line rounded-2xl bg-surface p-4" aria-label="Tus primeros pasos">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-bold">Tus primeros pasos · {doneCount}/{steps.length}</h2>
        <button aria-label="Ocultar primeros pasos" onClick={hide} className="flex size-11 items-center justify-center rounded-full text-muted active:bg-elevated">
          <X size={15} />
        </button>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {steps.map((s, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${s.done ? 'bg-income' : 'bg-line'}`} />
        ))}
      </div>
      <ul className="mt-2 divide-y divide-line">
        {steps.map((s) => (
          <li key={s.label}>
            <Link to={s.to} className="flex items-center gap-3 py-2.5">
              <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${s.done ? 'border-income bg-income text-bg' : 'border-line'}`}>{s.done && <Check size={14} strokeWidth={3} />}</span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm font-semibold ${s.done ? 'text-muted line-through' : ''}`}>{s.label}</span>
                {!s.done && <span className="block text-xs text-muted">{s.hint}</span>}
              </span>
              {!s.done && <ChevronRight size={16} className="text-muted" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
