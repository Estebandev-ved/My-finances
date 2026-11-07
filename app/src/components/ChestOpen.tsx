import { useRef, useState } from 'react'

const INK = '#1b1517'
const TAPS = 3

export type ChestState = 'wait' | 'ready' | 'done'

interface Props {
  state: ChestState
  /** El próximo baúl es dorado (cada 7.º) */
  golden: boolean
  /** Abre el baúl de verdad y devuelve el premio (null si ya estaba abierto) */
  onOpen: () => { coins: number; golden: boolean } | null
}

/** Moneditas que salen volando: dirección fija para que la animación sea siempre la misma. */
const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2
  const r = 70 + (i % 3) * 22
  return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * 0.8 - 40), delay: (i % 4) * 40 }
})

/** Baúl del día: se toca 3 veces, tiembla más cada vez y al final explota en monedas de Tití. */
export function ChestOpen({ state, golden, onOpen }: Props) {
  const [taps, setTaps] = useState(0)
  const [reward, setReward] = useState<{ coins: number; golden: boolean } | null>(null)
  const [shake, setShake] = useState(0)
  const busy = useRef(false)

  const opened = state === 'done' || reward !== null
  const gold = reward?.golden ?? golden

  const tap = () => {
    if (state !== 'ready' || reward || busy.current) return
    try {
      navigator.vibrate?.(taps + 1 === TAPS ? [30, 40, 60] : 15)
    } catch {
      /* sin vibración */
    }
    const next = taps + 1
    setTaps(next)
    setShake((s) => s + 1)
    if (next >= TAPS) {
      busy.current = true
      window.setTimeout(() => {
        setReward(onOpen())
        busy.current = false
      }, 380)
    }
  }

  const wood = gold ? '#c98a1a' : '#8a5a2b'
  const band = gold ? '#fff3b0' : '#e3b341'
  const label =
    state === 'ready' && !reward ? `Toca el baúl ${TAPS - taps} ${TAPS - taps === 1 ? 'vez' : 'veces'} para abrirlo` : opened ? 'Baúl abierto' : 'Baúl cerrado: anota un movimiento hoy'

  return (
    <div className="flex flex-col items-center">
      <button type="button" onClick={tap} disabled={state !== 'ready' || !!reward} aria-label={label} className="relative flex min-h-11 items-center justify-center rounded-3xl p-2 disabled:cursor-default">
        {state === 'ready' && !reward && <span aria-hidden className="chest-glow absolute inset-0 rounded-full" />}
        <svg viewBox="-30 -50 180 160" className={`relative h-36 w-40 ${state === 'ready' && !reward ? (taps === 0 ? 'chest-bounce' : 'chest-shake') : ''}`} key={shake} style={{ ['--k' as string]: taps }} aria-hidden>
          <ellipse cx="60" cy="96" rx="52" ry="7" fill="#000" opacity=".18" />
          {/* cuerpo */}
          <rect x="8" y="46" width="104" height="48" rx="6" fill={wood} stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={state === 'wait' ? 0.55 : 1} />
          <rect x="8" y="46" width="104" height="9" fill="#000" opacity=".12" />
          <rect x="52" y="46" width="16" height="48" fill={band} stroke={INK} strokeWidth={2.5} opacity={state === 'wait' ? 0.55 : 1} />
          {/* interior dorado cuando se abre */}
          {opened && <rect x="14" y="42" width="92" height="8" rx="3" fill="#ffd34d" />}
          {/* tapa */}
          <g className={opened ? 'chest-lid-open' : ''}>
            <path d="M8 46 v-14 q0 -20 52 -20 q52 0 52 20 v14z" fill={wood} stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={state === 'wait' ? 0.55 : 1} />
            <path d="M22 30 q8 -12 38 -14" stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity=".35" />
            <rect x="52" y="14" width="16" height="32" fill={band} stroke={INK} strokeWidth={2.5} opacity={state === 'wait' ? 0.55 : 1} />
          </g>
          {!opened && <circle cx="60" cy="48" r="6" fill={band} stroke={INK} strokeWidth={2.5} />}
          {state === 'wait' && (
            <g transform="translate(60 74)">
              <rect x="-8" y="-6" width="16" height="12" rx="2" fill="#6b6b76" stroke={INK} strokeWidth={2} />
              <path d="M-4 -6 v-4 q4 -6 8 0 v4" fill="none" stroke={INK} strokeWidth={2} />
            </g>
          )}
        </svg>

        {reward && (
          <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="chest-flash absolute size-32 rounded-full" />
            {SPARKS.map((s, i) => (
              <span key={i} className="chest-coin absolute size-4 rounded-full border-2" style={{ ['--dx' as string]: `${s.dx}px`, ['--dy' as string]: `${s.dy}px`, animationDelay: `${s.delay}ms`, background: gold ? '#fff3b0' : '#ffd34d', borderColor: INK }} />
            ))}
          </div>
        )}
      </button>

      {state === 'ready' && !reward && (
        <div className="mt-1 flex gap-1.5" aria-hidden>
          {Array.from({ length: TAPS }).map((_, i) => (
            <span key={i} className={`size-2.5 rounded-full border border-line ${i < taps ? 'bg-brand' : 'bg-elevated'}`} />
          ))}
        </div>
      )}

      {reward && (
        <div role="status" className="chest-reveal mt-2 text-center">
          <p className="font-display text-2xl font-bold text-warn">
            +{reward.coins} <span className="text-base">monedas de Tití</span>
          </p>
          <p className="text-xs text-muted">{reward.golden ? '¡Baúl dorado! Triple premio.' : 'Y +25 XP por anotar hoy.'}</p>
        </div>
      )}
    </div>
  )
}
