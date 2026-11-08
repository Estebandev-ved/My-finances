import { useLiveQuery } from 'dexie-react-hooks'
import { Radar } from 'lucide-react'
import { nowMs } from '../lib/clock'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { RADAR_DAYS, RADAR_MIN, moodRadar } from '../lib/moodRadar'

/** Radar de gastos emocionales (últimos 30 días): qué emoción pesa, qué día se repite. Todo queda en este teléfono. */
export function MoodRadarCard() {
  const txs = useLiveQuery(() => db.transactions.toArray())
  if (!txs) return null
  const radar = moodRadar(txs, nowMs())

  return (
    <section className="rise t-ink p-4" aria-label="Radar de gastos emocionales">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-elevated text-brand-soft">
          <Radar size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base font-bold leading-tight">Radar de gastos emocionales</h3>
          <p className="mt-0.5 text-xs text-muted">Últimos {RADAR_DAYS} días. Se arma con lo que anotas en "¿Cómo te sentías al gastar?".</p>
        </div>
      </div>

      {!radar.enough ? (
        <p className="mt-3 rounded-xl bg-elevated p-3 text-sm">
          {radar.tagged === 0
            ? `Cuando anotes un gasto, toca cómo te sentías. Con ${RADAR_MIN} gastos así, el radar te muestra tus patrones.`
            : `Llevas ${radar.tagged} de ${RADAR_MIN} gastos con emoción. Un poco más y el radar te muestra tus patrones.`}
        </p>
      ) : (
        <>
          <ul className="mt-3 space-y-2">
            {radar.rows.map((r) => (
              <li key={r.id}>
                <div className="flex items-center justify-between text-sm">
                  <span>
                    <span aria-hidden="true">{r.emoji}</span> {r.label}
                  </span>
                  <span className="tabular text-xs text-muted">
                    {r.count} {r.count === 1 ? 'gasto' : 'gastos'} · {formatCop(r.amount)}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={Math.round(r.share * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${r.label}: ${Math.round(r.share * 100)} %`}>
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(4, r.share * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <ul className="mt-3 space-y-2">
            {radar.insights.map((text) => (
              <li key={text} className="rounded-xl bg-brand/10 p-3 text-sm">
                {text}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
