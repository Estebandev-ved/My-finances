import { useEffect, useState } from 'react'

/** Identificador de esta versión de la app; lo pone el compilador (vite.config.ts) y coincide con /version.json. */
declare const __BUILD_ID__: string

/** Versión de la app que está corriendo (para el diagnóstico de Ajustes). */
export const BUILD_ID = __BUILD_ID__

const CHECK_EVERY_MS = 3 * 60_000

async function latestBuild(): Promise<string | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) return null
    return ((await res.json()) as { build?: string }).build ?? null
  } catch {
    return null
  }
}

/** ¿Ya hay una versión más nueva publicada que la que está corriendo? Se revisa al abrir, al volver a la app y cada 3 minutos. */
export function useUpdateAvailable() {
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    let alive = true
    const check = async () => {
      const latest = await latestBuild()
      if (alive && latest && latest !== __BUILD_ID__) setAvailable(true)
    }
    void check()
    const id = window.setInterval(check, CHECK_EVERY_MS)
    const onVisible = () => document.visibilityState === 'visible' && void check()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return available
}

/** Borra la copia guardada de la app y la recarga para traer la versión nueva. Tus datos no se tocan. */
export async function applyUpdate() {
  try {
    const regs = await navigator.serviceWorker?.getRegistrations()
    await Promise.all((regs ?? []).map((r) => r.unregister()))
    const keys = await caches.keys()
    await Promise.all(keys.map((k) => caches.delete(k)))
  } finally {
    window.location.reload()
  }
}
