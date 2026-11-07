import { CloudOff } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSyncStatus } from '../lib/cloud'
import { snoozeBackupNudge, staleBackupDays } from '../lib/lastBackup'
import { nowMs } from '../lib/clock'

/** Aviso en el inicio cuando el respaldo en la nube lleva días sin actualizarse: lo anotado solo vive en este celular. */
export function BackupNudge({ txCount }: { txCount: number }) {
  const sync = useSyncStatus()
  const [hidden, setHidden] = useState(false)
  // Si acaba de salir bien, no hay nada que avisar
  const days = sync.state === 'ok' || sync.state === 'syncing' ? null : staleBackupDays(txCount, nowMs())
  if (hidden || days === null) return null

  return (
    <div className="rise t-bar t-bar-warn flex items-start gap-3 p-3.5">
      <CloudOff size={22} className="mt-0.5 shrink-0 text-warn" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight">Tu respaldo lleva {days} días sin actualizarse</p>
        <p className="text-[12px] text-muted">Lo que anotaste solo está en este celular. Conéctate a internet y revisa en Ajustes que se esté guardando.</p>
        <div className="mt-2 flex gap-3 text-xs font-semibold">
          <Link to="/mas/ajustes" className="text-brand-soft">
            Revisar en Ajustes
          </Link>
          <button
            onClick={() => {
              snoozeBackupNudge()
              setHidden(true)
            }}
            className="text-muted"
          >
            Recordármelo mañana
          </button>
        </div>
      </div>
    </div>
  )
}
