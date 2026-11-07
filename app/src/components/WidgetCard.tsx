import { LayoutGrid, X } from 'lucide-react'
import { useState } from 'react'
import { nowMs } from '../lib/clock'
import { auth } from '../lib/firebase'
import { useGame } from '../lib/game'
import { viaApk } from '../lib/platform'
import { markWidgetAsked, syncWidget, unlinkWidget, widgetAsked, widgetCode, widgetLinkUrl, widgetPayload, type WidgetSize } from '../lib/widgetLink'

/** Vincula el widget y le pide a Android ponerlo en la pantalla de inicio (la persona confirma en el aviso de Android). */
function useWidgetLink() {
  const game = useGame()
  const [linked, setLinked] = useState(() => widgetCode() !== null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const link = async (size: WidgetSize) => {
    const uid = auth.currentUser?.uid
    if (!uid || !game) return false
    setBusy(true)
    setNote('')
    try {
      const code = widgetCode(true)
      if (!code) throw new Error('sin código')
      // El documento tiene que existir antes de que el widget lo consulte
      await syncWidget(uid, widgetPayload(game, nowMs()), true)
      markWidgetAsked()
      setLinked(true)
      window.location.href = widgetLinkUrl(code, size)
      setNote('Android te preguntará si lo quieres agregar a tu pantalla de inicio: acepta y listo.')
      return true
    } catch {
      setNote('No se pudo vincular. Revisa tu conexión e inténtalo de nuevo.')
      return false
    } finally {
      setBusy(false)
    }
  }

  const unlink = async () => {
    setBusy(true)
    try {
      await unlinkWidget()
      setLinked(false)
      setNote('Widget desvinculado. Ya no se guarda tu racha para él.')
    } catch {
      setNote('No se pudo desvincular. Revisa tu conexión.')
    } finally {
      setBusy(false)
    }
  }

  return { ready: !!game, linked, busy, note, link, unlink }
}

const CHOICES: { size: WidgetSize; title: string; hint: string }[] = [
  { size: 'big', title: 'Grande', hint: 'Rufo, racha y botones de ingreso y gasto' },
  { size: 'small', title: 'Compacto', hint: 'Solo Rufo y la llama, en un cuadrito' },
]

const COPY =
  'Pon a Rufo en tu pantalla de inicio: contento y con la llama encendida si hoy ya anotaste, triste si te falta. Para eso se guarda en tu nube solo tu racha y si hoy anotaste (sin montos), con un código secreto que solo tiene tu widget.'

/** Ajustes: vincular, elegir estilo o desvincular. Solo aparece si la app se abrió desde el APK. */
export function WidgetCard() {
  const { ready, linked, busy, note, link, unlink } = useWidgetLink()
  if (!viaApk()) return null

  return (
    <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
      <h2 className="h-mark flex items-center gap-2 font-display text-base font-bold">
        <LayoutGrid size={16} className="text-brand-soft" /> Widget de Rufo
      </h2>
      <p className="text-xs text-muted">{COPY}</p>
      <div className="grid grid-cols-2 gap-2">
        {CHOICES.map((c) => (
          <button key={c.size} disabled={busy || !ready} onClick={() => void link(c.size)} className="min-h-11 rounded-2xl bg-elevated px-3 py-3 text-left disabled:opacity-60">
            <span className="block text-sm font-semibold">{linked ? `Agregar ${c.title.toLowerCase()}` : c.title}</span>
            <span className="block text-[11px] text-muted">{c.hint}</span>
          </button>
        ))}
      </div>
      {linked && (
        <button disabled={busy} onClick={() => void unlink()} className="min-h-11 w-full rounded-2xl px-4 py-2 text-xs font-semibold text-muted underline disabled:opacity-60">
          Desvincular widget
        </button>
      )}
      {note && <p role="status" className="text-xs text-muted">{note}</p>}
    </section>
  )
}

/** Invitación del Inicio: pregunta si quiere a Rufo en su pantalla de inicio y deja elegir el estilo. Una sola vez. */
export function WidgetPrompt() {
  const { ready, busy, note, link } = useWidgetLink()
  const [hidden, setHidden] = useState(() => widgetAsked() || widgetCode() !== null)
  if (!viaApk() || hidden) return null

  const later = () => {
    markWidgetAsked()
    setHidden(true)
  }

  return (
    <section aria-label="Widget de Rufo" className="rise relative space-y-2 rounded-3xl border border-brand/30 bg-bubble p-3.5">
      <button aria-label="Ahora no" onClick={later} className="absolute right-1 top-1 grid size-11 place-items-center rounded-full text-muted">
        <X size={16} />
      </button>
      <b className="block pr-10 font-display text-sm text-ink">¿Quieres a Rufo en tu pantalla de inicio?</b>
      <p className="text-xs text-muted">Lo verás contento si hoy ya anotaste y triste si te falta, con la llama de tu racha. Elige cómo lo quieres y Android lo pone por ti.</p>
      <div className="grid grid-cols-2 gap-2">
        {CHOICES.map((c) => (
          <button
            key={c.size}
            disabled={busy || !ready}
            onClick={() => void link(c.size).then((ok) => ok && setHidden(true))}
            className="min-h-11 rounded-2xl bg-elevated px-3 py-2.5 text-left disabled:opacity-60"
          >
            <span className="block text-sm font-semibold">{c.title}</span>
            <span className="block text-[11px] text-muted">{c.hint}</span>
          </button>
        ))}
      </div>
      <button onClick={later} className="min-h-11 w-full text-xs font-semibold text-muted underline">
        Ahora no
      </button>
      {note && <p role="status" className="text-xs text-muted">{note}</p>}
    </section>
  )
}
