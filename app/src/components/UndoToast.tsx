import { Undo2 } from 'lucide-react'
import { runUndo, useUndoOffer } from '../lib/undo'

/** Aviso corto con "Deshacer", encima de la barra de abajo. */
export function UndoToast() {
  const offer = useUndoOffer()
  if (!offer) return null
  return (
    <div role="status" className="fixed inset-x-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3 shadow-2xl shadow-black/60" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
      <span className="min-w-0 flex-1 text-sm">{offer.message}</span>
      <button onClick={() => void runUndo()} className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-brand-soft">
        <Undo2 size={16} /> Deshacer
      </button>
    </div>
  )
}
