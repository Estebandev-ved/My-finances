/**
 * Datos técnicos para los reportes de problemas: versión, dispositivo y los últimos errores de la app.
 * NUNCA incluye movimientos, montos, notas ni nombres: solo lo que ayuda a encontrar el fallo.
 */
import { BUILD_ID } from './update'

const errors: string[] = []

export function pushError(message: string) {
  errors.push(message.replace(/\s+/g, ' ').slice(0, 280))
  if (errors.length > 8) errors.shift()
  // También a la nube (sin datos personales), cargando ese código solo cuando hace falta
  void import('./errorLog').then((m) => m.sendError(message)).catch(() => undefined)
}

/** Empieza a recordar los últimos errores que pasen en la app. */
export function initDiag() {
  window.addEventListener('error', (e) => pushError(`${e.message} (${(e.filename ?? '').split('/').pop() ?? '?'}:${e.lineno})`))
  window.addEventListener('unhandledrejection', (e) => pushError(`Promesa sin atender: ${String((e.reason as Error | undefined)?.message ?? e.reason)}`))
}

export interface Diagnostics {
  build: string
  route: string
  at: string
  standalone: boolean
  online: boolean
  theme: string
  viewport: string
  lang: string
  device: string
  errors: string[]
}

export function getDiagnostics(): Diagnostics {
  const nav = navigator as Navigator & { standalone?: boolean }
  return {
    build: BUILD_ID,
    route: location.pathname,
    at: new Date().toISOString(),
    standalone: !!window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true,
    online: navigator.onLine,
    theme: document.documentElement.dataset.theme ?? 'dark',
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    lang: navigator.language,
    device: navigator.userAgent.slice(0, 160),
    errors: [...errors],
  }
}
