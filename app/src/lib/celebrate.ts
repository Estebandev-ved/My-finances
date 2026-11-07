import { useSyncExternalStore } from 'react'
import { feel } from './feel'

export interface Celebration {
  id: number
  title: string
  subtitle: string
  level: number
}

let current: Celebration | null = null
let seq = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Fiesta con confeti (subir de nivel, insignia nueva…). */
export function celebrate(c: Omit<Celebration, 'id'>) {
  current = { ...c, id: ++seq }
  feel.win()
  emit()
}

export function clearCelebration() {
  current = null
  emit()
}

export const useCelebration = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => current,
  )
