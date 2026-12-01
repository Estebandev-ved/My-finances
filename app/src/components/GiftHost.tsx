import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Titi } from './Titi'
import { clearGiftToken, claimGiftRemote, fetchGift, readGiftToken, type Gift } from '../lib/gift'
import { claimLifetimeSeal, SEAL_KEY, useSavedGame } from '../lib/game'
import { useSession } from '../lib/session'

type View =
  | { kind: 'none' }
  | { kind: 'loading' }
  | { kind: 'offline' }
  | { kind: 'other' }
  | { kind: 'gift'; gift: Gift }

const COLORS = ['#e8b04a', '#ffffff', '#5fd39a', '#8db8f2', '#6aaed0']

/** El sello: un medallón dorado con el infinito. Lo dibujamos nosotros. */
export function LifetimeSeal({ size = 150, animate = false }: { size?: number; animate?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" role="img" aria-label="Sello de por vida" className={animate ? 'seal-pop' : undefined}>
      <defs>
        <radialGradient id="seal-g" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffe9a6" />
          <stop offset="55%" stopColor="#f5b82e" />
          <stop offset="100%" stopColor="#c88f0f" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="80" r="74" fill="url(#seal-g)" stroke="#8a5f00" strokeWidth="3" />
      <circle cx="80" cy="80" r="62" fill="none" stroke="#8a5f00" strokeWidth="2" strokeDasharray="3 5" opacity="0.7" />
      <path d="M44 80c0-14 10-22 22-22 18 0 28 44 48 44 12 0 18-9 18-22s-6-22-18-22c-20 0-30 44-48 44-12 0-22-8-22-22z" transform="translate(-2 -8) scale(.98)" fill="none" stroke="#6b4a00" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <text x="80" y="122" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="11.5" fontWeight="bold" letterSpacing="2" fill="#6b4a00">
        DE POR VIDA
      </text>
    </svg>
  )
}

/**
 * Regalo del correo de agradecimiento, a pantalla completa. Solo aparece si la persona llegó con el enlace del correo
 * (`?regalo=`) y existe un regalo suyo en `gifts/{uid}`. Las reglas de Firestore exigen el código del correo para reclamarlo.
 */
export function GiftHost() {
  const { uid, name } = useSession()
  const navigate = useNavigate()
  const saved = useSavedGame()
  const [token] = useState(() => readGiftToken())
  const [view, setView] = useState<View>(() => (token ? { kind: 'loading' } : { kind: 'none' }))
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let cancelled = false
    void (async () => {
      try {
        const gift = await fetchGift(uid)
        if (cancelled) return
        if (!gift) {
          clearGiftToken()
          return setView({ kind: 'other' })
        }
        if (gift.status === 'claimed') {
          // Ya lo reclamó (quizá en otro dispositivo): se le da el sello aquí sin repetir las monedas y se cierra el enlace
          claimLifetimeSeal(0)
          clearGiftToken()
          return setView({ kind: 'gift', gift })
        }
        setView({ kind: 'gift', gift })
      } catch {
        if (!cancelled) setView({ kind: 'offline' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, uid])

  if (view.kind === 'none') return null
  const close = () => setView({ kind: 'none' })
  const first = (name || '').trim().split(/\s+/)[0] || 'amigo'
  const shell = 'fade-in fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-y-auto px-6 py-10 text-center text-[#eaf2fb]'
  const bg = { background: 'radial-gradient(120% 90% at 50% 0%, #1f4f8f 0%, #12233b 55%, #08101d 100%)' }

  if (view.kind === 'loading') {
    return (
      <div role="status" className={shell} style={bg}>
        <Titi mood="thinking" size={110} />
        <p className="mt-4 text-sm opacity-80">Abriendo tu regalo…</p>
      </div>
    )
  }

  if (view.kind === 'offline' || view.kind === 'other') {
    return (
      <div role="dialog" aria-modal="true" className={shell} style={bg}>
        <Titi mood={view.kind === 'offline' ? 'surprised' : 'thinking'} size={110} />
        <h2 className="mt-4 font-display text-2xl font-bold">{view.kind === 'offline' ? 'Sin conexión' : 'Este regalo no es para esta cuenta'}</h2>
        <p className="mt-2 max-w-xs text-sm opacity-80">{view.kind === 'offline' ? 'Conéctate a internet y vuelve a abrir el enlace de tu correo.' : 'Entra con el mismo correo al que te llegó el mensaje y abre el enlace otra vez.'}</p>
        <button onClick={close} className="mt-6 min-h-11 rounded-full bg-[#3a78d6] px-6 text-sm font-bold text-white">
          Cerrar
        </button>
      </div>
    )
  }

  const gift = view.gift
  const claimedAlready = gift.status === 'claimed'
  const hasSeal = saved.claimed.includes(SEAL_KEY)

  const claim = async () => {
    if (!token || busy) return
    setBusy(true)
    setError('')
    try {
      await claimGiftRemote(uid, token)
      claimLifetimeSeal(gift.coins)
      clearGiftToken()
      setStep(3)
    } catch (e) {
      const code = (e as { code?: string }).code
      setError(code === 'permission-denied' ? 'Este enlace ya no sirve para reclamar. Abre el más reciente de tu correo.' : 'No pudimos reclamarlo. Revisa tu conexión e intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const finish = (to?: string) => {
    close()
    if (to) navigate(to)
  }

  const confetti = (n: number) =>
    Array.from({ length: n }, (_, i) => (
      <span
        key={i}
        aria-hidden="true"
        className="confetti pointer-events-none absolute top-0 rounded-[2px]"
        style={{ left: `${(i * 97) % 100}%`, width: 6 + (i % 3) * 2, height: 9 + (i % 4) * 2, background: COLORS[i % COLORS.length], '--x': `${((i * 41) % 120) - 60}px`, '--r': `${360 + ((i * 47) % 540)}deg`, '--t': `${2.4 + (i % 5) * 0.3}s`, '--w': `${(i % 8) * 0.08}s` } as React.CSSProperties}
      />
    ))

  // Ya lo había reclamado antes: solo se muestra el sello
  if (claimedAlready) {
    return (
      <div role="dialog" aria-modal="true" aria-label="Tu sello de por vida" className={shell} style={bg}>
        <LifetimeSeal size={150} animate />
        <h2 className="rise mt-5 font-display text-2xl font-bold">Tu sello de por vida ya está contigo</h2>
        <p className="rise mt-2 max-w-xs text-sm opacity-80" style={{ animationDelay: '120ms' }}>
          Tu lugar en Myfinance está asegurado. Gracias por ser parte de este proyecto.
        </p>
        <button onClick={() => finish()} className="mt-7 min-h-12 rounded-full bg-[#3a78d6] px-7 text-sm font-bold text-white">
          Seguir
        </button>
      </div>
    )
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Un regalo de Tití" className={shell} style={bg}>
      {step === 3 && confetti(54)}

      {step === 0 && (
        <>
          <div className="titi-pulse"><Titi mood="celebrate" size={150} /></div>
          <p className="rise mt-4 text-xs font-bold tracking-[0.25em] text-[#9cc7f0]">TIENES UN REGALO</p>
          <h2 className="rise mt-2 font-display text-3xl font-bold leading-tight" style={{ animationDelay: '100ms' }}>
            {first}, Tití<br />te trae algo
          </h2>
          <p className="rise mt-3 max-w-xs text-sm opacity-80" style={{ animationDelay: '200ms' }}>
            Es solo para ti, y llegó por tu correo.
          </p>
          <button onClick={() => setStep(1)} className="rise mt-8 min-h-12 rounded-full bg-[#3a78d6] px-8 text-base font-bold text-white active:scale-[0.97]" style={{ animationDelay: '300ms' }}>
            Abrir mi regalo
          </button>
        </>
      )}

      {step === 1 && (
        <>
          <Titi mood="happy" size={110} />
          <div className="mt-5 max-w-xs space-y-3.5">
            {gift.streak > 0 && (
              <p className="rise font-display text-xl font-bold">
                🔥 {gift.streak} {gift.streak === 1 ? 'día' : 'días'} seguidos cuidando tu plata
              </p>
            )}
            <p className="rise text-lg" style={{ animationDelay: '500ms' }}>
              Eres parte de un <b className="text-[#9cc7f0]">gran proyecto</b>.
            </p>
            <p className="rise text-base opacity-90" style={{ animationDelay: '1000ms' }}>
              Gracias por usar Myfinance. Lo apreciamos muchísimo, y por eso queremos darte algo que dure.
            </p>
          </div>
          <button onClick={() => setStep(2)} className="rise mt-8 min-h-12 rounded-full bg-[#3a78d6] px-8 text-base font-bold text-white active:scale-[0.97]" style={{ animationDelay: '1500ms' }}>
            Ver mi regalo
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <LifetimeSeal size={170} animate />
          <h2 className="rise mt-5 font-display text-3xl font-bold leading-tight" style={{ animationDelay: '300ms' }}>
            Sello de por vida
          </h2>
          <p className="rise mt-2 max-w-xs text-sm opacity-90" style={{ animationDelay: '450ms' }}>
            Tu cuenta tiene un lugar asegurado en Myfinance, con el plan Gratis: no se libera por inactividad, nunca.
          </p>
          {gift.coins > 0 && (
            <p className="rise mt-4 rounded-full bg-[#e8b04a]/15 px-4 py-1.5 text-sm font-bold text-[#f0c46a]" style={{ animationDelay: '600ms' }}>
              + {gift.coins} monedas de Tití para tu avatar
            </p>
          )}
          {error && (
            <p role="alert" className="mt-4 max-w-xs text-sm text-[#ff8a7a]">
              {error}
            </p>
          )}
          <button onClick={claim} disabled={busy} className="rise mt-7 min-h-12 rounded-full bg-[#3a78d6] px-8 text-base font-bold text-white active:scale-[0.97] disabled:opacity-60" style={{ animationDelay: '750ms' }}>
            {busy ? 'Guardando…' : 'Reclamar mi sello'}
          </button>
        </>
      )}

      {step === 3 && (
        <>
          <LifetimeSeal size={150} animate />
          <h2 className="rise mt-5 font-display text-3xl font-bold leading-tight">¡Es tuyo!</h2>
          <p className="rise mt-2 max-w-xs text-sm opacity-90" style={{ animationDelay: '150ms' }}>
            Tu cuenta ya tiene el sello de por vida{hasSeal && gift.coins > 0 ? ` y ${gift.coins} monedas nuevas` : ''}. Gracias por estar.
          </p>
          <div className="mt-7 flex flex-col gap-2.5">
            {gift.coins > 0 && (
              <button onClick={() => finish('/mas/avatar')} className="rise min-h-12 rounded-full bg-[#3a78d6] px-8 text-base font-bold text-white active:scale-[0.97]" style={{ animationDelay: '300ms' }}>
                Estrenar mis monedas
              </button>
            )}
            <button onClick={() => finish()} className="rise min-h-12 rounded-full border border-[#eaf2fb]/30 px-8 text-sm font-semibold" style={{ animationDelay: '400ms' }}>
              Seguir
            </button>
          </div>
        </>
      )}
    </div>
  )
}
