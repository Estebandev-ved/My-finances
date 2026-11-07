import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Character } from '../components/Character'
import { LegalLink } from '../components/LegalSheet'
import { WaitlistSheet } from '../components/WaitlistSheet'
import { authMessage, useAuth } from '../lib/auth'
import { getSpots, type Spots } from '../lib/members'
import { Glyph } from '../components/Glyph'

const field = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-3 text-sm outline-none placeholder:text-muted focus:border-brand'

export function Login() {
  const { signIn, signUp, signInGoogle, resetPassword, redirectError } = useAuth()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [waitlist, setWaitlist] = useState(false)
  const [spots, setSpots] = useState<Spots | null>(null)

  useEffect(() => {
    void getSpots().then(setSpots)
  }, [])

  const left = spots && spots.open ? Math.max(0, spots.max - spots.used) : 0
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const valid = email.includes('@') && password.length >= (mode === 'up' ? 8 : 1) && (mode === 'in' || name.trim().length > 0)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setError('')
    setInfo('')
    try {
      if (mode === 'in') await signIn(email, password)
      else await signUp(name, email, password)
    } catch (err) {
      setError(authMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const forgot = async () => {
    if (!email.includes('@')) {
      setError('Escribe tu correo arriba y vuelve a tocar "Olvidé mi contraseña".')
      return
    }
    try {
      await resetPassword(email)
      setError('')
      setInfo('Te enviamos un correo para crear una contraseña nueva. Revisa también el spam.')
    } catch (err) {
      setError(authMessage(err))
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 24px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
      <div className="flex flex-col items-center text-center">
        <Character name="rufo" mood="happy" className="w-40 rounded-[28px] shadow-[0_0_60px_rgb(37_131_116/0.3)]" />
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">
          My<span className="text-brand">finance</span>
        </h1>
        <p className="mt-1 text-sm text-muted">{mode === 'in' ? 'Qué bueno verte de nuevo.' : 'Crea tu cuenta, es gratis.'}</p>
      </div>

      {spots && (
        <p className={`mt-5 rounded-2xl border px-4 py-3 text-center text-sm ${left > 0 ? 'border-income/30 bg-income/10' : 'border-line bg-surface text-muted'}`}>
          {left > 0 ? (
            <>
              <Glyph k="🎟️" size={16} className="mr-1 inline align-[-3px]" />Quedan <b>{left}</b> de {spots.max} cupos. Los {spots.max} primeros usan Myfinance <b>gratis de por vida</b>.
            </>
          ) : (
            <>Los {spots.max} cupos del piloto ya se llenaron. Apúntate en la lista de espera.</>
          )}
        </p>
      )}

      <div role="tablist" className="mt-6 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1">
        {(['in', 'up'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m)
              setError('')
              setInfo('')
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition-colors ${mode === m ? 'bg-brand text-white' : 'text-muted'}`}
          >
            {m === 'in' ? 'Entrar' : 'Crear cuenta'}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={async () => {
          setError('')
          try {
            await signInGoogle()
          } catch (err) {
            setError(authMessage(err))
          }
        }}
        className="mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border border-line bg-surface py-3.5 text-sm font-semibold transition-transform active:scale-[0.98]"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.4-4.7 7l7.3 5.7c4.3-4 6.8-9.9 6.8-17.1z" />
          <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
        Continuar con Google
      </button>

      <div className="my-4 flex items-center gap-3 text-[11px] text-muted">
        <span className="h-px flex-1 bg-line" /> o con tu correo <span className="h-px flex-1 bg-line" />
      </div>

      {redirectError && (
        <p role="alert" className="mb-3 text-sm text-expense">
          {redirectError}
        </p>
      )}

      <form onSubmit={submit} className="space-y-3">
        {mode === 'up' && (
          <div>
            <label htmlFor="name" className="text-xs text-muted">
              ¿Cómo te llamas?
            </label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="given-name" placeholder="Tu nombre" className={field} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="text-xs text-muted">
            Correo
          </label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" placeholder="tucorreo@gmail.com" className={field} />
        </div>
        <div>
          <label htmlFor="password" className="text-xs text-muted">
            Contraseña {mode === 'up' && <span>(mínimo 8 caracteres)</span>}
          </label>
          <div className="relative">
            <input id="password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} className={`${field} pr-11`} />
            <button type="button" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-muted">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-expense">
            {error}
          </p>
        )}
        {info && (
          <p role="status" className="text-sm text-income">
            {info}
          </p>
        )}

        <button type="submit" disabled={!valid || busy} className="w-full rounded-2xl bg-brand py-3.5 font-display text-base font-bold text-white shadow-lg shadow-brand/30 transition-all active:scale-[0.98] disabled:bg-elevated disabled:text-muted disabled:shadow-none">
          {busy ? 'Un momento…' : mode === 'in' ? 'Entrar' : 'Crear mi cuenta'}
        </button>

        {mode === 'in' && (
          <button type="button" onClick={() => void forgot()} className="w-full py-2 text-xs text-muted underline-offset-2 hover:underline">
            Olvidé mi contraseña
          </button>
        )}
      </form>

      {left === 0 && (
        <button type="button" onClick={() => setWaitlist(true)} className="mt-6 w-full rounded-2xl border border-dashed border-line py-3 text-sm font-semibold text-brand-soft active:bg-elevated">
          Únete a la lista de espera
        </button>
      )}
      {waitlist && <WaitlistSheet onClose={() => setWaitlist(false)} />}

      <div className="mt-auto pt-8 text-center text-[11px] leading-snug text-muted">
        Tus datos se guardan en tu teléfono y en un respaldo privado que solo tú puedes leer.
        {mode === 'up' && <> Al crear tu cuenta aceptas la política de privacidad y los términos.</>} <LegalLink />
      </div>
    </div>
  )
}
