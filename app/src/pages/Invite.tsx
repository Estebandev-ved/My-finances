import { KeyRound, MailCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar } from '../components/Character'
import { WaitlistSheet } from '../components/WaitlistSheet'
import { useAuth } from '../lib/auth'
import { ADMIN_EMAIL, auth } from '../lib/firebase'
import { autoJoin, getSpots, normalizeCode, prettyCode, redeemInvite, type Spots } from '../lib/members'

type State = 'checking' | 'joining' | 'full' | 'closed' | 'unverified' | 'error'

const TITLES: Record<State, string> = {
  checking: 'Un momento…',
  joining: 'Creando tu cuenta…',
  full: '¡Se llenaron los cupos!',
  closed: 'La entrada está cerrada por ahora',
  unverified: 'Verifica tu correo',
  error: 'Algo falló',
}

/**
 * Entrada al piloto. Mientras haya cupos, quien se registra entra solo (con el correo verificado).
 * Si se llenaron, queda la lista de espera; el código de invitación sigue sirviendo como llave del admin.
 */
export function Invite({ uid, name, email, onJoined }: { uid: string; name: string; email: string; onJoined: () => void }) {
  const { signOut, resendVerification } = useAuth()
  const [state, setState] = useState<State>('checking')
  const [spots, setSpots] = useState<Spots | null>(null)
  const [code, setCode] = useState('')
  const [showCode, setShowCode] = useState(false)
  const [waitlist, setWaitlist] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const isAdminEmail = email === ADMIN_EMAIL
  const started = useRef(false)

  const tryJoin = useCallback(async () => {
    setState('checking')
    setError('')
    // Refresca el estado del correo y la credencial: las reglas leen "correo verificado" de ahí
    await auth.currentUser?.reload().catch(() => undefined)
    await auth.currentUser?.getIdToken(true).catch(() => undefined)
    const s = await getSpots()
    setSpots(s)
    if (!s || !s.open) return setState('closed')
    if (s.used >= s.max) return setState('full')
    if (auth.currentUser?.emailVerified !== true) return setState('unverified')
    setState('joining')
    const res = await autoJoin(uid, name, email)
    if (res === 'ok') return onJoined()
    setState(res === 'full' ? 'full' : 'error')
  }, [uid, name, email, onJoined])

  useEffect(() => {
    if (started.current) return
    started.current = true
    void tryJoin()
  }, [tryJoin])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await redeemInvite(uid, name, email, code)
      onJoined()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo canjear el código.')
      setBusy(false)
    }
  }

  const left = spots ? Math.max(0, spots.max - spots.used) : 0
  const loading = state === 'checking' || state === 'joining'

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 24px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
      <div className="flex items-center gap-3">
        <Avatar name={state === 'full' || state === 'closed' ? 'don-preston' : 'rufo'} size={56} />
        <h1 className="font-display text-2xl font-bold leading-tight">{TITLES[state]}</h1>
      </div>

      {loading && (
        <div className="mt-8 flex flex-col items-center gap-3 text-center" role="status">
          <span className="coin-spin flex size-12 items-center justify-center rounded-full border border-[#b8791a] bg-[radial-gradient(circle_at_30%_30%,#ffe08a,#f5a524_60%,#c47d0e)] font-display text-xl font-black text-[#7a4a05]">$</span>
          <p className="text-sm text-muted">{state === 'joining' ? 'Guardando tu lugar en el piloto…' : 'Revisando los cupos…'}</p>
        </div>
      )}

      {state === 'unverified' && (
        <section className="mt-4 rounded-2xl border border-brand/30 bg-surface p-4">
          <p className="text-sm text-ink/90">
            Quedan <b>{left}</b> cupos y uno es tuyo. Solo falta confirmar que el correo es tuyo: te enviamos un enlace a <b>{email}</b>. Ábrelo, toca el enlace y vuelve aquí.
          </p>
          <button onClick={() => void tryJoin()} className="mt-3 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white active:scale-[0.98]">
            Ya lo verifiqué
          </button>
          <button
            onClick={async () => setInfo(await resendVerification().then(() => 'Enviado de nuevo. Revisa también el spam.').catch(() => 'Espera un momento antes de reenviar.'))}
            className="mt-2 w-full py-2 text-xs font-semibold text-brand-soft"
          >
            Reenviar el correo
          </button>
          {info && <p className="text-center text-xs text-muted">{info}</p>}
        </section>
      )}

      {state === 'full' && (
        <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
          <p className="text-sm text-ink/90">Los {spots?.max ?? 30} primeros ya están dentro y usan Myfinance gratis de por vida. Apúntate en la lista de espera y te escribimos apenas se abran más cupos.</p>
          <button onClick={() => setWaitlist(true)} className="mt-3 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white active:scale-[0.98]">
            Apuntarme en la lista de espera
          </button>
        </section>
      )}

      {state === 'closed' && (
        <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
          <p className="text-sm text-ink/90">Por ahora estamos probando Myfinance con un grupo pequeño. Apúntate en la lista de espera o, si alguien te dio un código de invitación, úsalo abajo.</p>
          <button onClick={() => setWaitlist(true)} className="mt-3 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white active:scale-[0.98]">
            Apuntarme en la lista de espera
          </button>
        </section>
      )}

      {state === 'error' && (
        <section className="mt-4 rounded-2xl border border-expense/40 bg-expense/10 p-4">
          <p className="text-sm">No pude guardar tu lugar. Revisa tu conexión e inténtalo otra vez.</p>
          <button onClick={() => void tryJoin()} className="mt-3 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white">
            Reintentar
          </button>
        </section>
      )}

      {!loading && (
        <div className="mt-6">
          {showCode ? (
            <form onSubmit={submit} className="space-y-3">
              <label htmlFor="code" className="text-xs text-muted">
                Tu código de invitación
              </label>
              <div className="relative">
                <KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="code"
                  value={code}
                  onChange={(e) => setCode(prettyCode(normalizeCode(e.target.value).slice(0, 8)))}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="ABCD-1234"
                  className="tabular w-full rounded-xl border border-line bg-elevated py-3.5 pl-10 pr-4 font-display text-lg tracking-widest outline-none placeholder:text-muted focus:border-brand"
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-expense">
                  {error}
                </p>
              )}
              <button type="submit" disabled={normalizeCode(code).length !== 8 || busy} className="w-full rounded-2xl bg-elevated py-3.5 font-display font-bold disabled:text-muted">
                {busy ? 'Un momento…' : 'Entrar con código'}
              </button>
            </form>
          ) : (
            <button onClick={() => setShowCode(true)} className="w-full py-2 text-center text-xs font-semibold text-brand-soft">
              ¿Tienes un código de invitación?
            </button>
          )}
        </div>
      )}

      {isAdminEmail && (
        <section className="mt-6 rounded-2xl border border-warn/40 bg-warn/10 p-4 text-xs">
          <p className="flex items-center gap-2 font-semibold">
            <MailCheck size={16} className="text-warn" /> ¿Eres el administrador?
          </p>
          <p className="mt-1 text-muted">Entras directo cuando tu correo esté verificado. Revisa tu bandeja (y el spam).</p>
          <div className="mt-2 flex gap-4 font-semibold">
            <button onClick={async () => setInfo(await resendVerification().then(() => 'Enviado de nuevo.').catch(() => 'Espera un momento antes de reenviar.'))}>Reenviar enlace</button>
            <button
              onClick={async () => {
                await auth.currentUser?.reload().catch(() => undefined)
                await auth.currentUser?.getIdToken(true).catch(() => undefined)
                onJoined()
              }}
            >
              Ya lo verifiqué
            </button>
          </div>
        </section>
      )}

      {waitlist && <WaitlistSheet onClose={() => setWaitlist(false)} />}

      <button onClick={() => void signOut()} className="mt-auto pt-8 text-center text-xs text-muted underline-offset-2 hover:underline">
        Cerrar sesión ({email})
      </button>
    </div>
  )
}
