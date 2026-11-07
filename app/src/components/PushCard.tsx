import { Bell, BellOff } from 'lucide-react'
import { useState } from 'react'
import { usePush } from '../lib/push'

const DISMISS_KEY = 'myfinance:push-dismissed'

const isIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

const dismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/** Invita a activar los avisos del celular (por ejemplo, cuando hay una versión nueva). En Ajustes (`always`) sirve de interruptor. */
export function PushCard({ uid, always = false }: { uid: string; always?: boolean }) {
  const { state, turnOn, turnOff } = usePush(uid)
  const [hidden, setHidden] = useState(dismissed)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  if (state === 'unsupported') {
    if (always) return <p className="text-xs text-muted">Este navegador no permite avisos. En iPhone funcionan al instalar la app desde Safari (iOS 16.4 o más) y abrirla desde su ícono.</p>
    // En iPhone, Safari solo permite avisos a las apps instaladas: se explica en vez de no mostrar nada
    if (!isIphone() || hidden) return null
    return (
      <section aria-label="Activar avisos" className="rise rounded-3xl border border-line bg-surface p-3.5 text-xs text-muted">
        <b className="block font-display text-sm text-ink">Para recibir avisos, instala la app</b>
        En Safari toca Compartir → «Agregar a pantalla de inicio» y ábrela desde su ícono. Ahí podrás activar los avisos.
      </section>
    )
  }
  if (!always && (state === 'on' || state === 'denied' || hidden)) return null

  const toggle = async () => {
    setBusy(true)
    setNote('')
    try {
      if (state === 'on') await turnOff()
      else {
        const r = await turnOn()
        if (r === 'denied') setNote('Bloqueaste los avisos. Actívalos desde los ajustes del navegador o del teléfono.')
      }
    } catch {
      setNote('No se pudo cambiar. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  if (always) {
    return (
      <div>
        <button role="switch" aria-checked={state === 'on'} disabled={busy} onClick={() => void toggle()} className="flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-sm font-semibold disabled:opacity-60">
          Avisos en este dispositivo
          <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${state === 'on' ? 'bg-income' : 'bg-line'}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${state === 'on' ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        {state === 'denied' && <p className="mt-1.5 text-xs text-warn">Los avisos están bloqueados. Actívalos en los ajustes del navegador o del teléfono.</p>}
        {note && <p className="mt-1.5 text-xs text-warn">{note}</p>}
      </div>
    )
  }

  return (
    <section aria-label="Activar avisos" className="rise flex items-center gap-3 rounded-3xl border border-line bg-surface p-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-elevated text-brand-soft">
        <Bell size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-sm font-bold leading-tight">Entérate cuando haya novedades</h2>
        <p className="text-xs text-muted">Te avisamos si sale una versión nueva, sin spam.</p>
        {note && <p className="mt-1 text-xs text-warn">{note}</p>}
        <div className="mt-2 flex items-center gap-3">
          <button disabled={busy} onClick={() => void toggle()} className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white active:scale-95 disabled:opacity-60">
            Activar avisos
          </button>
          <button
            onClick={() => {
              try {
                localStorage.setItem(DISMISS_KEY, '1')
              } catch {
                /* sin almacenamiento */
              }
              setHidden(true)
            }}
            className="flex items-center gap-1 text-xs text-muted"
          >
            <BellOff size={12} /> Ahora no
          </button>
        </div>
      </div>
    </section>
  )
}
