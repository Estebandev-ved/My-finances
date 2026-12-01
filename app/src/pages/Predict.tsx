import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SubPage } from '../components/SubPage'
import { Titi } from '../components/Titi'
import { bogotaIso, todayIso } from '../lib/clock'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { setPrediction, useSavedGame } from '../lib/game'

/** ¿Cuánto gastarás hoy? Predices en la mañana y la app compara con lo que llevas anotado. */
export function PredictPage() {
  const day = todayIso()
  const saved = useSavedGame()
  const txs = useLiveQuery(() => db.transactions.toArray())
  const [text, setText] = useState('')
  const n = Number(text.replace(/\D/g, ''))
  const predicted = saved.predictDay === day && saved.predictAmount > 0 ? saved.predictAmount : null
  const spent = (txs ?? []).filter((t) => t.type === 'expense' && bogotaIso(t.date) === day).reduce((s, t) => s + t.amount, 0)

  const save = () => {
    if (!n) return
    setPrediction(day, n)
    setText('')
  }

  const gap = predicted === null ? 0 : Math.abs(spent - predicted)
  const close = predicted !== null && predicted > 0 && gap / predicted <= 0.2

  return (
    <SubPage title="¿Cuánto gastarás hoy?" back="/mapa">
      <div className="t-ink rise flex items-center gap-3 p-4">
        <Titi mood="thinking" size={64} />
        <p className="text-sm">Piensa en tu día: transporte, comida, antojos. Di una cifra y en la noche vemos qué tan cerca quedaste.</p>
      </div>

      {predicted === null ? (
        <>
          <label htmlFor="pred" className="block text-xs font-medium text-muted">
            Mi predicción para hoy
          </label>
          <input id="pred" value={n ? formatCop(n) : ''} onChange={(e) => setText(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className="tabular min-h-14 w-full rounded-2xl border border-line bg-surface px-4 text-2xl font-bold outline-none focus:border-maize" />
          <button type="button" onClick={save} disabled={!n} className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand font-semibold text-white active:scale-[0.98] disabled:opacity-40">
            Guardar predicción
          </button>
        </>
      ) : (
        <section className="t-ink rise space-y-3 p-4" aria-live="polite">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Predijiste</span>
            <span className="tabular font-semibold">{formatCop(predicted)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Llevas hoy</span>
            <span className="tabular font-semibold text-expense">{formatCop(spent)}</span>
          </div>
          <p className="rounded-xl bg-elevated p-3 text-xs">
            {spent === 0 ? 'Aún no has anotado gastos hoy. Vuelve en la noche para ver qué tan cerca quedaste.' : close ? '¡Vas casi exacto! Conoces bien tu día.' : spent > predicted ? `Gastaste ${formatCop(gap)} más de lo que pensabas. Eso también es información.` : `Vas ${formatCop(gap)} por debajo de tu predicción.`}
          </p>
          <button type="button" onClick={() => setPrediction(day, 0)} className="min-h-11 text-xs font-semibold text-brand-soft">
            Cambiar predicción
          </button>
        </section>
      )}

      <Link to="/mapa" className="flex min-h-12 items-center justify-center rounded-2xl border border-line bg-elevated text-sm font-semibold">
        Volver al mapa
      </Link>
    </SubPage>
  )
}
