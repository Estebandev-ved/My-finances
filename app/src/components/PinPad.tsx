import { Delete } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const
export const PIN_LENGTH = 4

/** Teclado numérico de 4 dígitos. Llama a `onComplete` una sola vez al llegar al cuarto dígito y se limpia solo. */
export function PinPad({ onComplete, error, disabled }: { onComplete: (pin: string) => void; error?: boolean; disabled?: boolean }) {
  const [pin, setPin] = useState('')
  const value = useRef('') // fuente de verdad: evita efectos dentro de actualizaciones de estado
  const set = useCallback((v: string) => {
    value.current = v
    setPin(v)
  }, [])

  // Al fallar, borramos para que pueda reintentar
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- el padre avisa del error y aquí se borra el PIN para reintentar
    if (error) set('')
  }, [error, set])

  const press = useCallback(
    (k: string) => {
      if (disabled) return
      if (k === 'del') return set(value.current.slice(0, -1))
      if (!/^\d$/.test(k) || value.current.length >= PIN_LENGTH) return
      const next = value.current + k
      set(next)
      if (next.length === PIN_LENGTH) {
        // avisamos al terminar y limpiamos para el siguiente intento o paso
        setTimeout(() => {
          onComplete(next)
          setTimeout(() => set(''), 150)
        }, 80)
      }
    },
    [disabled, onComplete, set],
  )

  // Teclado físico (computador)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('del')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  return (
    <div className="w-full max-w-xs">
      <div className={`mb-6 flex justify-center gap-4 ${error ? 'animate-[shake_0.3s]' : ''}`} role="img" aria-label={`${pin.length} de ${PIN_LENGTH} dígitos`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span key={i} className={`size-4 rounded-full border-2 transition-colors ${i < pin.length ? (error ? 'border-expense bg-expense' : 'border-brand bg-brand') : 'border-line'}`} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button key={k} onClick={() => press(k)} aria-label={k === 'del' ? 'Borrar' : k} disabled={disabled} className="flex h-14 items-center justify-center rounded-2xl bg-elevated font-display text-2xl font-semibold transition-transform active:scale-95 active:bg-line disabled:opacity-40">
              {k === 'del' ? <Delete size={22} /> : k}
            </button>
          ),
        )}
      </div>
    </div>
  )
}
