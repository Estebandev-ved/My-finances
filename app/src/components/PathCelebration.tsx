import { useEffect } from 'react'
import { feel } from '../lib/feel'
import { PATH_COINS } from '../lib/game'
import { Cutout } from './Scenes'

/** Monedas que salen volando: dirección fija para que siempre se vea igual. */
const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2
  const r = 80 + (i % 3) * 24
  return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * 0.8 - 30), delay: (i % 5) * 40 }
})

/** Celebración al completar la ruta del día: Tití salta, salen monedas, vibra el celular. Se cierra sola o con un toque. */
export function PathCelebration({ streak, onClose }: { streak: number; onClose: () => void }) {
  useEffect(() => {
    feel.coin()
    try {
      navigator.vibrate?.([30, 40, 60])
    } catch {
      /* sin vibración */
    }
    const t = window.setTimeout(onClose, 3200)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div role="dialog" aria-label="Ruta de hoy completa" onClick={onClose} className="fade-in fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg/95 px-6 text-center">
      <div className="relative flex items-center justify-center">
        <span aria-hidden className="chest-flash absolute size-40 rounded-full" />
        {SPARKS.map((s, i) => (
          <span key={i} aria-hidden className="chest-coin absolute size-4 rounded-full border-2" style={{ ['--dx' as string]: `${s.dx}px`, ['--dy' as string]: `${s.dy}px`, animationDelay: `${s.delay}ms`, background: '#ffd34d', borderColor: '#1b1517' }} />
        ))}
        <div className="sc-hop-slow">
          <Cutout name="rufo" mood="celebrate" className="w-32" />
        </div>
      </div>
      <h2 className="rise mt-4 font-display text-2xl font-bold">¡Ruta de hoy completa!</h2>
      <p className="chest-reveal mt-2 font-display text-xl font-bold text-warn">
        +{PATH_COINS} <span className="text-base">monedas de Tití</span>
      </p>
      <p className="mt-1 text-sm text-muted">{streak >= 2 ? `Llevas ${streak} días seguidos. Nos vemos mañana.` : 'Buen comienzo. Nos vemos mañana.'}</p>
      <p className="mt-6 text-xs text-muted">Toca para seguir</p>
    </div>
  )
}
