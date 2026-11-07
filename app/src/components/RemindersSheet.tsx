import { AlertCircle, BellRing, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Reminder } from '../lib/reminders'
import { Character } from './Character'
import { Sheet } from './Sheet'

const STYLE = {
  late: { icon: AlertCircle, color: 'text-expense', bg: 'bg-expense/15' },
  soon: { icon: BellRing, color: 'text-warn', bg: 'bg-warn/15' },
  info: { icon: Info, color: 'text-brand-soft', bg: 'bg-brand/15' },
} as const

/** Lista de pendientes: cobros, fiados, presupuestos, insumos y recurrentes por venir. */
export function RemindersSheet({ reminders, onClose }: { reminders: Reminder[]; onClose: () => void }) {
  return (
    <Sheet title="Pendientes" onClose={onClose}>
      {reminders.length === 0 ? (
        <div className="flex flex-col items-center py-2 text-center">
          <Character name="rufo" mood="happy" className="w-32 rounded-3xl opacity-90" />
          <p className="mt-3 font-display text-lg font-bold">Todo al día</p>
          <p className="mt-1 text-sm text-muted">No tienes nada pendiente. Tití está tranquilo.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {reminders.map((r) => {
            const { icon: Icon, color, bg } = STYLE[r.level]
            const body = (
              <>
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${bg} ${color}`}>
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{r.title}</span>
                  <span className="block truncate text-xs text-muted">{r.detail}</span>
                </span>
              </>
            )
            const cls = 'flex items-center gap-3 rounded-2xl border border-line bg-elevated p-3 active:bg-line'
            return (
              <li key={r.id}>
                {r.href ? (
                  <a href={r.href} target="_blank" rel="noopener noreferrer" onClick={onClose} className={cls}>
                    {body}
                  </a>
                ) : (
                  <Link to={r.to} onClick={onClose} className={cls}>
                    {body}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Sheet>
  )
}
