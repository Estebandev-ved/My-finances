import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { applyUpdate } from '../lib/update'

/**
 * Recarga la app y trae la última versión publicada (borra la copia guardada en el teléfono, no tus datos).
 * `compact` = solo el ícono, para la cabecera; si no, un botón con texto.
 */
export function ReloadButton({ compact = false }: { compact?: boolean }) {
  const [busy, setBusy] = useState(false)
  const reload = () => {
    setBusy(true)
    void applyUpdate()
  }

  if (compact) {
    return (
      <button aria-label="Recargar la app" onClick={reload} disabled={busy} className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-muted active:scale-95">
        <RefreshCw size={17} className={busy ? 'animate-spin' : ''} />
      </button>
    )
  }
  return (
    <button onClick={reload} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 text-sm font-semibold text-muted active:bg-elevated disabled:opacity-60">
      <RefreshCw size={16} className={busy ? 'animate-spin' : ''} /> {busy ? 'Recargando…' : 'Recargar la app'}
    </button>
  )
}
