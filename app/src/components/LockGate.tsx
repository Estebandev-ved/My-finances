import { Fingerprint, LockKeyhole } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../lib/auth'
import { LOCK_EVENT, clearLock, readLock, verifyBiometric, verifyPin } from '../lib/lock'
import { Avatar } from './Character'
import { PinPad } from './PinPad'
import { nowMs } from '../lib/clock'

const MAX_TRIES = 5
const COOLDOWN_MS = 30_000

/** Cubre la app con el desbloqueo (PIN o biometría) al abrirla y al volver tras un rato fuera. */
export function LockGate({ children }: { children: React.ReactNode }) {
  const { signOut } = useAuth()
  const [config, setConfig] = useState(readLock)
  const [locked, setLocked] = useState(() => readLock().mode !== 'none')
  const [error, setError] = useState(false)
  const [tries, setTries] = useState(0)
  const [until, setUntil] = useState(0)
  const [now, setNow] = useState(nowMs)
  const [forgot, setForgot] = useState(false)
  const hiddenAt = useRef<number | null>(null)

  // Si cambian los ajustes de bloqueo, los releemos (sin bloquear en ese instante)
  useEffect(() => {
    const onChange = () => {
      const c = readLock()
      setConfig(c)
      if (c.mode === 'none') setLocked(false)
    }
    window.addEventListener(LOCK_EVENT, onChange)
    return () => window.removeEventListener(LOCK_EVENT, onChange)
  }, [])

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now()
      else if (hiddenAt.current !== null) {
        const c = readLock()
        if (c.mode !== 'none' && Date.now() - hiddenAt.current >= c.timeoutMs) setLocked(true)
        hiddenAt.current = null
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Cuenta regresiva del bloqueo temporal por intentos fallidos
  useEffect(() => {
    if (until <= Date.now()) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [until])

  const unlock = useCallback(() => {
    setLocked(false)
    setError(false)
    setTries(0)
  }, [])

  const tryBio = useCallback(async () => {
    if (config.mode === 'bio' && config.credId && (await verifyBiometric(config.credId))) unlock()
  }, [config, unlock])

  // Al aparecer el candado, ofrecemos la biometría de una vez (si el sistema lo permite sin toque previo)
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- pide la biometría al aparecer el candado; el estado cambia al terminar
    if (locked && config.mode === 'bio') void tryBio()
  }, [locked, config.mode, tryBio])

  const onPin = async (pin: string) => {
    if (await verifyPin(pin)) return unlock()
    const n = tries + 1
    setError(true)
    setTimeout(() => setError(false), 400)
    if (n >= MAX_TRIES) {
      setTries(0)
      setUntil(Date.now() + COOLDOWN_MS)
      setNow(Date.now())
    } else setTries(n)
  }

  const wait = Math.max(0, Math.ceil((until - now) / 1000))

  const active = locked && config.mode !== 'none'

  return (
    <>
      {/* La app sigue montada debajo (no pierde dónde estabas) pero inerte mientras está bloqueada */}
      <div inert={active || undefined} aria-hidden={active || undefined}>
        {children}
      </div>
      {active && (
      <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-bg px-6" role="dialog" aria-modal="true" aria-label="App bloqueada">
        <Avatar name="rufo" size={72} />
        <h1 className="mt-4 flex items-center gap-2 font-display text-xl font-bold">
          <LockKeyhole size={18} className="text-brand-soft" /> Myfinance bloqueada
        </h1>
        <p className="mb-6 mt-1 h-5 text-sm text-muted" role="status">
          {wait > 0 ? `Demasiados intentos. Espera ${wait} s.` : error ? 'PIN incorrecto' : 'Escribe tu PIN'}
        </p>
        <PinPad onComplete={(p) => void onPin(p)} error={error} disabled={wait > 0} />
        {config.mode === 'bio' && (
          <button onClick={() => void tryBio()} className="mt-5 flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold">
            <Fingerprint size={18} className="text-brand-soft" /> Usar Face ID / huella
          </button>
        )}
        {forgot ? (
          <div className="mt-6 max-w-xs rounded-2xl border border-line bg-surface p-3 text-center text-xs">
            <p className="text-muted">Quitamos el bloqueo y cerramos tu sesión. Al volver a entrar con tu contraseña, tus datos se recuperan.</p>
            <div className="mt-2 flex justify-center gap-2">
              <button onClick={() => setForgot(false)} className="rounded-lg bg-elevated px-3 py-1.5 font-semibold">
                Cancelar
              </button>
              <button
                onClick={async () => {
                  clearLock()
                  await signOut()
                }}
                className="rounded-lg bg-brand px-3 py-1.5 font-bold text-white"
              >
                Continuar
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setForgot(true)} className="mt-6 text-xs text-muted underline-offset-2 hover:underline">
            Olvidé mi PIN
          </button>
        )}
      </div>
      )}
    </>
  )
}
