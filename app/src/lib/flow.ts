import { useSyncExternalStore } from 'react'

/** Un extremo del recorrido del dinero: una cuenta con su saldo antes y después. */
export interface FlowNode {
  label: string
  before: number
  after: number
}

export interface FlowEvent {
  id: number
  /** transfer: de una cuenta a otra. in: entra plata. out: sale plata. */
  tone: 'transfer' | 'in' | 'out'
  amount: number
  from?: FlowNode
  to?: FlowNode
}

let current: FlowEvent | null = null
let seq = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Muestra a pantalla completa cómo se mueve la plata. */
export function playFlow(e: Omit<FlowEvent, 'id'>) {
  current = { ...e, id: ++seq }
  emit()
}

export function clearFlow() {
  current = null
  emit()
}

export const useFlow = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => current,
  )

/** ¿La persona pidió menos movimiento en su teléfono? */
export const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
