import { doc, getDoc } from 'firebase/firestore'
import { useSyncExternalStore } from 'react'
import { fs } from './firebase'

/** Quien entró al piloto antes de esta fecha es fundador: Myfinance gratis de por vida (incluye el plan de pago Plus cuando exista; el sello de racha NO lo incluye). */
export const FOUNDER_UNTIL = Date.UTC(2027, 0, 1)

const KEY = 'myfinance:founder'
const listeners = new Set<() => void>()

export function isFounder(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Lee cuándo entró la persona (su documento de miembro) y lo recuerda en este dispositivo. */
export async function syncFounder(uid: string) {
  try {
    const joined = (await getDoc(doc(fs, 'members', uid))).data()?.joinedAt?.toMillis?.() as number | undefined
    if (joined === undefined) return
    const next = joined < FOUNDER_UNTIL
    if (next === isFounder()) return
    localStorage.setItem(KEY, next ? '1' : '0')
    listeners.forEach((l) => l())
  } catch {
    /* sin internet: se vuelve a intentar la próxima vez */
  }
}

export const useFounder = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    isFounder,
  )
