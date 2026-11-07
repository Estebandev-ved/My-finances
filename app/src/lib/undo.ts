import { useSyncExternalStore } from 'react'

export interface UndoOffer {
  id: number
  message: string
  undo: () => void | Promise<void>
}

const SHOW_MS = 7000
let current: UndoOffer | null = null
let seq = 0
let timer: number | undefined
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Ofrece "Deshacer" unos segundos después de borrar algo. Una sola oferta a la vez: la nueva reemplaza a la anterior. */
export function offerUndo(message: string, undo: UndoOffer['undo']) {
  window.clearTimeout(timer)
  current = { id: ++seq, message, undo }
  emit()
  timer = window.setTimeout(dismissUndo, SHOW_MS)
}

export function dismissUndo() {
  window.clearTimeout(timer)
  current = null
  emit()
}

export async function runUndo() {
  const offer = current
  dismissUndo()
  if (offer) await offer.undo()
}

export const useUndoOffer = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => current,
  )
