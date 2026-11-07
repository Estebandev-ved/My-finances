import { useSyncExternalStore } from 'react'

export type TextSize = 'normal' | 'big' | 'bigger'

/** Porcentaje del tamaño base. Toda la app usa rem, así que cambia todo el texto y los espacios juntos. */
export const TEXT_SIZES: { id: TextSize; label: string; pct: number }[] = [
  { id: 'normal', label: 'Normal', pct: 100 },
  { id: 'big', label: 'Grande', pct: 112 },
  { id: 'bigger', label: 'Más grande', pct: 125 },
]

const KEY = 'myfinance:text-size'
const listeners = new Set<() => void>()

const clean = (v: unknown): TextSize => (v === 'big' || v === 'bigger' ? v : 'normal')

function read(): TextSize {
  try {
    return clean(localStorage.getItem(KEY))
  } catch {
    return 'normal'
  }
}

let size = read()

/** Pone el tamaño en la página. Se llama al abrir la app y cada vez que se cambia. */
export function applyTextSize() {
  const pct = TEXT_SIZES.find((t) => t.id === size)?.pct ?? 100
  document.documentElement.style.fontSize = pct === 100 ? '' : `${pct}%`
}

export function setTextSize(next: TextSize) {
  size = clean(next)
  try {
    localStorage.setItem(KEY, size)
  } catch {
    /* sin almacenamiento */
  }
  applyTextSize()
  listeners.forEach((l) => l())
}

export const useTextSize = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => size,
  )
