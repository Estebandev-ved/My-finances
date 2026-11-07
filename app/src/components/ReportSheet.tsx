import { useState } from 'react'
import { getDiagnostics } from '../lib/diag'
import { REPORT_KINDS, sendReport, type ReportKind } from '../lib/listen'
import { useSession } from '../lib/session'
import { Sheet } from './Sheet'

/** Formulario para contar un problema. Los datos técnicos se pueden ver antes de enviar y se pueden quitar. */
export function ReportSheet({ onClose, initialKind = 'bug', initialText = '' }: { onClose: () => void; initialKind?: ReportKind; initialText?: string }) {
  const session = useSession()
  const [kind, setKind] = useState<ReportKind>(initialKind)
  const [text, setText] = useState(initialText)
  const [tech, setTech] = useState(true)
  const [showTech, setShowTech] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      await sendReport(session.uid, session.name, { kind, text, tech })
      setSent(true)
    } catch {
      setError('No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.')
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <Sheet title="¡Gracias!" onClose={onClose}>
        <p className="text-sm text-ink/90">Recibimos tu reporte. Lo revisamos y, si hace falta, te respondemos: lo verás en Más → Ayuda y comentarios.</p>
        <button onClick={onClose} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white">
          Cerrar
        </button>
      </Sheet>
    )
  }

  return (
    <Sheet title="Contarnos un problema" onClose={onClose}>
      <div className="grid gap-2" role="radiogroup" aria-label="Qué pasó">
        {REPORT_KINDS.map((k) => (
          <button key={k.id} role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)} className={`rounded-2xl border p-3 text-left transition-colors ${kind === k.id ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
            <span className="block text-sm font-semibold">{k.label}</span>
            <span className="block text-xs text-muted">{k.hint}</span>
          </button>
        ))}
      </div>

      <label htmlFor="rep-text" className="mt-4 block text-sm font-semibold">
        Cuéntanos qué pasó
      </label>
      <textarea id="rep-text" value={text} onChange={(e) => setText(e.target.value.slice(0, 1000))} rows={4} placeholder="Qué estabas haciendo, qué esperabas y qué pasó en cambio" className="mt-1 w-full resize-none rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />
      <p className="text-right text-xs text-muted">{text.length}/1000</p>

      <button role="switch" aria-checked={tech} onClick={() => setTech(!tech)} className="mt-2 flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-left text-sm font-semibold">
        <span>
          Adjuntar datos técnicos
          <span className="block text-xs font-normal text-muted">Versión, tipo de celular y los últimos errores. Nunca tus movimientos ni tus montos.</span>
        </span>
        <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${tech ? 'bg-income' : 'bg-line'}`}>
          <span className={`size-5 rounded-full bg-white transition-transform ${tech ? 'translate-x-5' : ''}`} />
        </span>
      </button>
      {tech && (
        <>
          <button onClick={() => setShowTech(!showTech)} className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-brand-soft">
            {showTech ? 'Ocultar' : 'Ver exactamente qué se envía'}
          </button>
          {showTech && <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-elevated p-3 text-xs leading-snug text-muted">{JSON.stringify(getDiagnostics(), null, 2)}</pre>}
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void send()} disabled={text.trim().length < 3 || busy} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        {busy ? 'Enviando…' : 'Enviar reporte'}
      </button>
    </Sheet>
  )
}
