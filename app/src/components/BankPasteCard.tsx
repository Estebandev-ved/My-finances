import { ClipboardPaste } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { parseBankMessage } from '../lib/bankMessage'

/** Un toque para anotar el mensaje del banco que acabas de copiar. Funciona en iPhone y Android. */
export function BankPasteCard() {
  const navigate = useNavigate()
  const [msg, setMsg] = useState('')

  const paste = async () => {
    setMsg('')
    try {
      const text = await navigator.clipboard.readText()
      if (!parseBankMessage(text)) return setMsg('No encontré un monto en lo que copiaste. Copia el mensaje completo del banco e intenta de nuevo.')
      navigate(`/nuevo?texto=${encodeURIComponent(text.slice(0, 600))}`)
    } catch {
      setMsg('No pude leer lo copiado. Permite pegar cuando el celular te lo pregunte, o usa el botón rojo +.')
    }
  }

  return (
    <section className="rise rounded-2xl border border-line bg-surface p-3.5">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-elevated text-brand-soft">
          <ClipboardPaste size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-tight">¿Te llegó un mensaje del banco?</span>
          <span className="block text-xs text-muted">
            Cópialo y toca Pegar.{' '}
            <Link to="/mas/rapido" className="font-semibold text-brand-soft">
              Más rápido →
            </Link>
          </span>
        </span>
        <button onClick={() => void paste()} className="min-h-11 shrink-0 rounded-full bg-brand px-4 text-sm font-bold text-white active:scale-95">
          Pegar
        </button>
      </div>
      {msg && (
        <p role="status" className="mt-2 text-xs text-warn">
          {msg}
        </p>
      )}
    </section>
  )
}
