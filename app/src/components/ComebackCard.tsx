import { Coins } from 'lucide-react'
import { useState } from 'react'
import { Titi } from './Titi'
import { todayIso } from '../lib/clock'
import { clearComeback, COMEBACK_COINS, readComeback } from '../lib/comeback'
import { claimComeback } from '../lib/game'

/**
 * Regalo de regreso: aparece en el Inicio solo cuando la persona vuelve tras 7 días o más sin abrir la app.
 * Las monedas son de Tití (sirven en el clóset del avatar) y no tienen valor en plata real.
 */
export function ComebackCard() {
  const [pending] = useState(() => readComeback(Date.now()))
  const [claimed, setClaimed] = useState(false)
  if (!pending) return null

  const claim = () => {
    claimComeback(todayIso())
    clearComeback()
    setClaimed(true)
  }

  return (
    <section className="rise t-ink hero-card relative overflow-hidden p-4" aria-label="Regalo de regreso">
      <div className="flex items-center gap-3">
        <div className="shrink-0 titi-pulse" aria-hidden="true">
          <Titi mood="celebrate" size={72} />
        </div>
        <div className="min-w-0 flex-1">
          {claimed ? (
            <>
              <h2 className="font-display text-lg font-bold leading-tight">¡Listo! +{COMEBACK_COINS} monedas</h2>
              <p className="mt-1 text-xs text-muted">Ya son tuyas. Pásate por el clóset de tu avatar y estrénalas.</p>
            </>
          ) : (
            <>
              <h2 className="font-display text-lg font-bold leading-tight">¡Qué bueno verte de nuevo!</h2>
              <p className="mt-1 text-xs text-muted">
                Pasaron {pending.days} días. Tití te guardó un regalo por volver.
              </p>
              <button onClick={claim} className="mt-2.5 flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-bold text-white active:scale-[0.97]">
                <Coins size={16} aria-hidden="true" /> Reclamar {COMEBACK_COINS} monedas
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
