import { useSyncExternalStore } from 'react'

export type ThemePref = 'dark' | 'light' | 'auto'

const KEY = 'myfinance:theme'
const listeners = new Set<() => void>()

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'auto' ? v : 'dark'
  } catch {
    return 'dark'
  }
}

let pref = readPref()

const systemLight = () => !!window.matchMedia?.('(prefers-color-scheme: light)').matches
const effective = (p: ThemePref): 'dark' | 'light' => (p === 'auto' ? (systemLight() ? 'light' : 'dark') : p)

/** Pone el tema en la página (colores, barra del navegador y controles nativos). */
export function applyTheme() {
  const t = effective(pref)
  const root = document.documentElement
  root.dataset.theme = t
  root.style.colorScheme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#F6F5F2' : '#0B0B0D')
}

export function setTheme(next: ThemePref) {
  pref = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* sin almacenamiento */
  }
  applyTheme()
  listeners.forEach((l) => l())
}

/** Arranque: aplica el tema guardado y sigue al sistema cuando está en "Automático". */
export function initTheme() {
  applyTheme()
  window.matchMedia?.('(prefers-color-scheme: light)').addEventListener('change', () => pref === 'auto' && applyTheme())
}

export const useTheme = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => pref,
  )
