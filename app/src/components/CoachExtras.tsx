import { useLiveQuery } from 'dexie-react-hooks'
import { Repeat, Users } from 'lucide-react'
import { useAvatar } from '../lib/avatar'
import { useBenchmark } from '../lib/benchmark'
import type { CoachReport } from '../lib/coach'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { detectRecurring } from '../lib/subscriptions'

const dayFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })

/** Gastos que se repiten cada mes con un valor casi igual: las suscripciones que a veces se olvidan. */
export function RecurringCard() {
  const list = useLiveQuery(async () => detectRecurring(await db.transactions.toArray()))
  if (!list || list.length === 0) return null
  const monthly = list.reduce((s, r) => s + r.amount, 0)
  return (
    <section className="rise rounded-2xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Repeat size={16} className="text-brand-soft" /> Gastos que se repiten
      </h2>
      <p className="mt-1 text-xs text-muted">
        Suman <b className="text-ink">{formatCop(monthly)}</b> al mes (<b className="text-ink">{formatCop(monthly * 12)}</b> al año). ¿Todos los usas?
      </p>
      <ul className="mt-2 divide-y divide-line">
        {list.slice(0, 6).map((r) => (
          <li key={r.name} className="flex items-center gap-3 py-2 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.name}</span>
              <span className="block text-xs text-muted">
                {r.count} cobros · próximo hacia el {dayFmt.format(r.next)}
              </span>
            </span>
            <span className="text-right">
              <span className="tabular block font-semibold">{formatCop(r.amount)}</span>
              <span className="tabular block text-xs text-muted">{formatCop(r.yearly)}/año</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">Las detectamos por el nombre que le pones al movimiento. Si cancelas alguna, deja de aparecer sola.</p>
    </section>
  )
}

/** Cómo va tu ahorro frente al grupo. Son cifras anónimas y juntas: nunca de una persona. */
export function BenchmarkCard({ report }: { report: CoachReport }) {
  const b = useBenchmark()
  const { cfg } = useAvatar()
  if (!b || b.avgRate === null || report.savingsRate === null) return null
  const mine = report.savingsRate
  const diff = mine - b.avgRate
  const seg = b.segments.find((s) => s.id === cfg.profession)
  return (
    <section className="rise rounded-2xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Users size={16} className="text-brand-soft" /> Frente al grupo
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-elevated p-3">
          <p className="text-xs text-muted">Tú ahorras</p>
          <p className={`tabular font-display text-2xl font-bold ${mine >= 0 ? '' : 'text-expense'}`}>{mine}%</p>
        </div>
        <div className="rounded-xl bg-elevated p-3">
          <p className="text-xs text-muted">El grupo, en promedio</p>
          <p className="tabular font-display text-2xl font-bold">{b.avgRate}%</p>
        </div>
      </div>
      <p className={`mt-3 text-sm ${diff >= 0 ? 'text-income' : 'text-warn'}`}>
        {diff >= 5 ? `¡Vas ${Math.round(diff)} puntos por encima del grupo!` : diff >= -5 ? 'Vas parejo con el grupo.' : `Estás ${Math.round(-diff)} puntos por debajo del grupo: el Coach te da ideas para subir.`}
      </p>
      {seg && seg.avgRate !== null && (
        <p className="mt-1 text-xs text-muted">
          Entre {seg.label.toLowerCase()} ({seg.n} personas) el promedio es {seg.avgRate}%.
        </p>
      )}
      <p className="mt-2 text-xs text-muted">Cifras anónimas de {b.n} personas que aceptaron compartir. Nadie ve las tuyas por separado.</p>
    </section>
  )
}
