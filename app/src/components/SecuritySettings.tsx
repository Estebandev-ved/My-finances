import { Fingerprint, KeyRound, LockOpen, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { LOCK_EVENT, TIMEOUTS, biometricAvailable, clearLock, readLock, registerBiometric, savePin, writeLock, type LockMode } from '../lib/lock'
import { useSession } from '../lib/session'
import { PinPad } from './PinPad'
import { Sheet } from './Sheet'

const OPTIONS: { mode: LockMode; title: string; hint: string; icon: typeof KeyRound }[] = [
  { mode: 'none', title: 'Sin bloqueo', hint: 'Entras directo', icon: LockOpen },
  { mode: 'pin', title: 'PIN de 4 dígitos', hint: 'Lo escribes al abrir la app', icon: KeyRound },
  { mode: 'bio', title: 'Face ID o huella', hint: 'Con PIN de respaldo', icon: Fingerprint },
]

/** Elegir cómo se bloquea Myfinance en este teléfono. */
export function SecuritySettings() {
  const session = useSession()
  const [cfg, setCfg] = useState(readLock)
  const [bioOk, setBioOk] = useState(false)
  const [setup, setSetup] = useState<'pin' | 'bio' | null>(null)
  const [first, setFirst] = useState<string | null>(null)
  const [mismatch, setMismatch] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    void biometricAvailable().then(setBioOk)
    const onChange = () => setCfg(readLock())
    window.addEventListener(LOCK_EVENT, onChange)
    return () => window.removeEventListener(LOCK_EVENT, onChange)
  }, [])

  const choose = (mode: LockMode) => {
    setMessage('')
    if (mode === 'none') return clearLock()
    if (mode === cfg.mode) return
    setFirst(null)
    setMismatch(false)
    setSetup(mode)
  }

  const onPin = async (pin: string) => {
    if (first === null) {
      setFirst(pin)
      return
    }
    if (pin !== first) {
      setMismatch(true)
      setFirst(null)
      setTimeout(() => setMismatch(false), 600)
      return
    }
    const mode = setup!
    await savePin(pin, mode)
    if (mode === 'bio') {
      try {
        const credId = await registerBiometric(session.email || session.name)
        writeLock({ ...readLock(), mode: 'bio', credId })
        setMessage('Listo: Face ID o huella activados, con tu PIN de respaldo.')
      } catch {
        writeLock({ ...readLock(), mode: 'pin' })
        setMessage('No se pudo activar Face ID o huella. Quedó solo el PIN.')
      }
    } else setMessage('Listo: tu PIN está activo.')
    setSetup(null)
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <ShieldCheck size={16} className="text-brand-soft" /> Bloqueo de la app
      </h2>
      <p className="text-xs text-muted">Elige cómo se protege Myfinance en este teléfono. Es solo de este dispositivo: tu PIN no se guarda en ningún servidor.</p>

      <div className="space-y-2" role="radiogroup" aria-label="Tipo de bloqueo">
        {OPTIONS.map(({ mode, title, hint, icon: Icon }) => {
          const disabled = mode === 'bio' && !bioOk
          const on = cfg.mode === mode
          return (
            <button
              key={mode}
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => choose(mode)}
              className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors disabled:opacity-40 ${on ? 'border-brand bg-brand/10' : 'border-line bg-elevated'}`}
            >
              <Icon size={20} className={on ? 'text-brand-soft' : 'text-muted'} />
              <span className="flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-xs text-muted">{disabled ? 'Este dispositivo o navegador no lo permite' : hint}</span>
              </span>
              <span className={`flex size-5 items-center justify-center rounded-full border-2 ${on ? 'border-brand' : 'border-line'}`}>{on && <span className="size-2.5 rounded-full bg-brand" />}</span>
            </button>
          )
        })}
      </div>

      {cfg.mode !== 'none' && (
        <>
          <div>
            <p className="text-xs text-muted">Pedir desbloqueo después de estar fuera de la app:</p>
            <div className="mt-2 flex gap-2">
              {TIMEOUTS.map((t) => (
                <button key={t.ms} onClick={() => writeLock({ ...cfg, timeoutMs: t.ms })} aria-pressed={cfg.timeoutMs === t.ms} className={`rounded-full border px-3 py-1 text-xs font-medium ${cfg.timeoutMs === t.ms ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line text-muted'}`}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() => {
              setFirst(null)
              setSetup(cfg.mode === 'bio' ? 'bio' : 'pin')
            }}
            className="w-full rounded-2xl bg-elevated py-2.5 text-sm font-semibold"
          >
            Cambiar PIN
          </button>
        </>
      )}

      {message && (
        <p role="status" className="text-xs text-income">
          {message}
        </p>
      )}

      {setup && (
        <Sheet title={first === null ? 'Crea tu PIN' : 'Repite tu PIN'} onClose={() => setSetup(null)}>
          <div className="flex flex-col items-center pb-2">
            <p className="mb-5 text-center text-xs text-muted" role="status">
              {mismatch ? 'No coinciden. Empieza de nuevo.' : first === null ? 'Elige 4 dígitos que recuerdes.' : 'Escríbelo otra vez para confirmar.'}
            </p>
            <PinPad onComplete={(p) => void onPin(p)} error={mismatch} />
          </div>
        </Sheet>
      )}
    </section>
  )
}
