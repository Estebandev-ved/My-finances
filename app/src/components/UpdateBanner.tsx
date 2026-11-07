import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { applyUpdate, useUpdateAvailable } from '../lib/update'

/** Aparece cuando se publicó una versión nueva y esta app todavía corre la anterior. */
export function UpdateBanner() {
  const available = useUpdateAvailable()
  const [busy, setBusy] = useState(false)
  if (!available) return null

  return (
    <div role="status" className="mb-4 flex items-center gap-3 rounded-2xl border border-brand/40 bg-brand/10 p-3 text-xs">
      <RefreshCw size={18} className={`shrink-0 text-brand-soft ${busy ? 'animate-spin' : ''}`} />
      <p className="flex-1">
        <b className="block text-sm">Hay una versión nueva de Myfinance</b>
        Actualiza para ver las mejoras. Tus datos no se tocan.
      </p>
      <button
        disabled={busy}
        onClick={() => {
          setBusy(true)
          void applyUpdate()
        }}
        className="rounded-full bg-brand px-4 py-2 font-bold text-white active:scale-95 disabled:opacity-60"
      >
        Actualizar
      </button>
    </div>
  )
}
