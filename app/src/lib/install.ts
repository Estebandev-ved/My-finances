import { useSyncExternalStore } from 'react'

/** Evento no estándar que Chrome/Edge en Android lanzan cuando la app se puede instalar. */
interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'myfinance:install-dismissed'
const DISMISS_DAYS = 7

let deferred: InstallEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream

// El evento puede llegar antes de que se pinte cualquier pantalla: se escucha desde que carga este módulo
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    deferred = null
    emit()
  })
}

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY))
    return at > 0 && Date.now() - at < DISMISS_DAYS * 86_400_000
  } catch {
    return false
  }
}

export type InstallState = 'hidden' | 'android' | 'ios'

/** ¿Se puede ofrecer la instalación? Android con botón nativo; iPhone con instrucciones (Safari no tiene botón). */
function getState(): InstallState {
  if (installed || isStandalone()) return 'hidden'
  if (deferred) return 'android'
  if (isIos()) return 'ios'
  return 'hidden'
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useInstall() {
  const state = useSyncExternalStore(subscribe, getState)
  return {
    state,
    /** Abre el cuadro nativo de instalación (solo Android). Devuelve si la persona aceptó. */
    install: async () => {
      if (!deferred) return false
      const ev = deferred
      await ev.prompt()
      const { outcome } = await ev.userChoice
      // El evento solo sirve una vez
      deferred = null
      emit()
      return outcome === 'accepted'
    },
    dismissedRecently: recentlyDismissed(),
    dismiss: () => {
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()))
      } catch {
        /* sin almacenamiento */
      }
      emit()
    },
  }
}
