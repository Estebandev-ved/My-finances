import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { Coin, Cutout, Skyline } from './Scenes'

const STEPS = ['Contando tus billetes…', 'Sumando tus rendimientos…', 'Revisando tus ventas…', 'Armando tu mundo…', '¡Listo, socio!']
const STEP_MS = 440
const STARS: [string, string, number][] = [
  ['12%', '14%', 1],
  ['70%', '9%', 0.7],
  ['40%', '22%', 0.5],
  ['86%', '26%', 0.8],
]

/**
 * Pantalla de inicio con "ilusión de esfuerzo": Tití recorre las etapas de su mundo mientras la app abre y cinco
 * monedas se van llenando. Dura poco (~2,2 s) y termina cuando los datos locales realmente están listos.
 */
export function Splash({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    let cancelled = false
    const timers = STEPS.map((_, i) => window.setTimeout(() => !cancelled && setStep(i), i * STEP_MS))
    const minWait = new Promise((r) => window.setTimeout(r, STEPS.length * STEP_MS))
    Promise.all([db.open(), minWait]).then(() => !cancelled && onDone())
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
  }, [onDone])

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center overflow-hidden bg-bg" role="status" aria-label="Abriendo Myfinance">
      <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-brand/15 to-transparent" aria-hidden="true" />
      {STARS.map(([x, y, o], i) => (
        <span key={i} className="absolute size-1.5 rounded-full bg-ink" style={{ left: x, top: y, opacity: o * 0.6 }} aria-hidden="true" />
      ))}

      <h1 className="relative mt-[12dvh] font-display text-4xl font-bold tracking-tight">
        My<span className="text-brand">finance</span>
      </h1>

      <div className="absolute inset-x-0 top-[34dvh] opacity-90" aria-hidden="true">
        <Skyline />
      </div>

      <div className="absolute inset-x-0 bottom-[calc(22dvh+4px)] flex justify-center" aria-hidden="true">
        <div className="sc-hop relative">
          <Cutout name="rufo" mood={step === STEPS.length - 1 ? 'celebrate' : 'happy'} className="w-44" />
          {[0, 1, 2].map((i) => (
            <span key={i} className="sc-float absolute right-4 top-1/2" style={{ '--d': `${i * 0.8}s` } as React.CSSProperties}>
              <Coin size={20} />
            </span>
          ))}
        </div>
      </div>

      <div className="sc-ground absolute inset-x-0 bottom-[22dvh] h-1.5" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-[22dvh] border-t-4 border-[#0B0B0D] bg-elevated" aria-hidden="true" />

      <div className="absolute inset-x-0 flex flex-col items-center" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 3dvh)' }}>
        <div className="flex gap-2" aria-hidden="true">
          {STEPS.map((_, i) => (
            <Coin key={i} size={22} off={i > step} className={i === step ? 'sc-fill' : ''} />
          ))}
        </div>
        <p key={step} className="rise mt-2 h-5 text-sm text-muted">
          {STEPS[step]}
        </p>
      </div>
    </div>
  )
}
