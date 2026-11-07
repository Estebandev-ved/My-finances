import { WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Letrero discreto cuando no hay internet: lo anotado se guarda en el celular y se respalda al volver. */
export function OfflineBanner() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  if (online) return null
  return (
    <div role="status" className="mb-3 flex items-center gap-2 rounded-xl border border-line bg-elevated px-3 py-2 text-xs text-muted">
      <WifiOff size={14} className="shrink-0" />
      Sin internet: sigue anotando, todo se guarda en tu celular y se respalda cuando vuelvas a conectarte.
    </div>
  )
}
