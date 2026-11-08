import { useLiveQuery } from 'dexie-react-hooks'
import { Snowflake } from 'lucide-react'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'
import { wishPhase } from '../lib/cooler'

/** Aviso del Inicio: solo sale cuando un antojo ya terminó de enfriarse y falta decidir. */
export function CoolerCard() {
  const ready = useLiveQuery(async () => {
    const now = Date.now()
    return (await db.wishes.where('status').equals('waiting').toArray()).filter((w) => wishPhase(w, now) === 'ready')
  })
  if (!ready?.length) return null
  const first = ready[0]
  return (
    <Link to="/mas/enfriador" className="rise t-bar flex items-center gap-3 p-3.5 active:scale-[0.99]">
      <Snowflake size={22} className="shrink-0 text-brand-soft" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-tight">{ready.length === 1 ? `¿Todavía quieres "${first.name}"?` : `${ready.length} antojos ya se enfriaron`}</span>
        <span className="block text-xs text-muted">Ya pasó el tiempo. Decide con la cabeza fría.</span>
      </span>
    </Link>
  )
}
