/** Hacia dónde se desliza la pantalla nueva: adelante (entra por la derecha), atrás (por la izquierda) o solo fundido. */
export type NavDirection = 'forward' | 'back' | 'fade'

/** Pestañas de la barra de abajo, en orden de izquierda a derecha. */
const TABS = ['/', '/mapa', '/ahorro', '/mas']

const parts = (p: string) => p.split('/').filter(Boolean)

export function navDirection(prev: string, next: string): NavDirection {
  if (prev === next) return 'fade'
  const a = parts(prev)
  const b = parts(next)
  // Entrar a una pantalla hija (/mas → /mas/metas) es ir adelante; salir de ella, volver atrás
  if (b.length > a.length && a.every((s, i) => b[i] === s)) return 'forward'
  if (a.length > b.length && b.every((s, i) => a[i] === s)) return 'back'
  // Entre pestañas: según su orden en la barra
  const ia = TABS.indexOf(prev)
  const ib = TABS.indexOf(next)
  if (ia >= 0 && ib >= 0) return ib > ia ? 'forward' : 'back'
  if (b.length !== a.length) return b.length > a.length ? 'forward' : 'back'
  return 'fade'
}
