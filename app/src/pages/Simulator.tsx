import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { Helpful } from '../components/Helpful'
import { SubPage } from '../components/SubPage'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { nowMs } from '../lib/clock'
import { Glyph } from '../components/Glyph'

const MAX_WEEKS = 52 * 30
const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
const field = 'tabular mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'
const num = (s: string) => Number(s.replace(/\D/g, '') || 0)

/** Cuántas semanas tarda en llegar a la meta aportando cada semana, con rendimiento anual opcional. */
export function simulate(target: number, have: number, perWeek: number, ea: number) {
  const rw = (1 + ea / 100) ** (1 / 52) - 1
  const series: { w: number; v: number }[] = [{ w: 0, v: have }]
  let v = have
  let w = 0
  if (have >= target) return { weeks: 0, series }
  if (perWeek <= 0 && rw <= 0) return { weeks: null, series }
  while (v < target && w < MAX_WEEKS) {
    v = v * (1 + rw) + perWeek
    w++
    series.push({ w, v })
  }
  return { weeks: v >= target ? w : null, series }
}

const human = (weeks: number) => {
  if (weeks < 9) return `${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`
  const months = Math.round(weeks / 4.345)
  if (months < 24) return `${months} meses`
  const years = Math.floor(months / 12)
  const rest = months % 12
  return `${years} ${years === 1 ? 'año' : 'años'}${rest ? ` y ${rest} ${rest === 1 ? 'mes' : 'meses'}` : ''}`
}

/** "Si ahorras $50.000 a la semana llegas en 14 semanas": el porqué de ahorrar, con números. */
export function SimulatorPage() {
  const goals = useLiveQuery(() => db.goals.toArray())
  const [target, setTarget] = useState('')
  const [have, setHave] = useState('0')
  const [amount, setAmount] = useState('50000')
  const [per, setPer] = useState<'week' | 'month'>('week')
  const [ea, setEa] = useState(0)

  const perWeek = per === 'week' ? num(amount) : (num(amount) * 12) / 52
  const t = num(target)
  const base = useMemo(() => (t > 0 ? simulate(t, num(have), perWeek, ea) : null), [t, have, perWeek, ea])
  const more = useMemo(() => (t > 0 ? simulate(t, num(have), perWeek * 1.2, ea) : null), [t, have, perWeek, ea])
  const arrival = base?.weeks != null ? new Date(nowMs() + base.weeks * 7 * 86_400_000) : null
  const saved = base?.weeks != null && more?.weeks != null ? base.weeks - more.weeks : 0
  // Para que el dibujo no tenga miles de puntos
  const step = base ? Math.max(1, Math.ceil(base.series.length / 80)) : 1

  return (
    <SubPage title="Simulador de metas">
      <p className="rise text-sm text-muted">Pon cuánto necesitas y cuánto puedes aportar: te digo cuándo llegas y qué pasa si aportas un poco más.</p>

      {goals && goals.length > 0 && (
        <div className="rise flex flex-wrap gap-2" role="group" aria-label="Usar una de tus metas">
          {goals.map((g) => (
            <button
              key={g.id}
              onClick={() => {
                setTarget(String(g.target))
                setHave(String(Math.round(g.saved)))
              }}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium active:scale-95"
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      <section className="rise space-y-3 rounded-3xl border border-line bg-surface p-4">
        <label className="block text-xs text-muted">
          ¿Cuánto necesitas? (COP)
          <input value={t ? formatCop(t) : ''} onChange={(e) => setTarget(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={field} />
        </label>
        <label className="block text-xs text-muted">
          ¿Cuánto llevas ya?
          <input value={num(have) ? formatCop(num(have)) : ''} onChange={(e) => setHave(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={field} />
        </label>
        <div>
          <p className="text-xs text-muted">¿Cuánto aportas?</p>
          <div className="mt-1 flex gap-2">
            <input value={num(amount) ? formatCop(num(amount)) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 12))} inputMode="numeric" placeholder="$ 0" aria-label="Aporte" className={`${field} mt-0 flex-1`} />
            <div role="radiogroup" aria-label="Frecuencia" className="flex rounded-xl border border-line bg-elevated p-0.5 text-xs font-semibold">
              {(['week', 'month'] as const).map((p) => (
                <button key={p} role="radio" aria-checked={per === p} onClick={() => setPer(p)} className={`rounded-lg px-3 ${per === p ? 'bg-brand text-white' : 'text-muted'}`}>
                  {p === 'week' ? 'Semana' : 'Mes'}
                </button>
              ))}
            </div>
          </div>
        </div>
        <label className="block text-xs text-muted">
          Rendimiento anual (opcional): <b className="text-ink">{ea}%</b> E.A.
          <input type="range" min={0} max={20} step={1} value={ea} onChange={(e) => setEa(Number(e.target.value))} className="mt-2 w-full accent-[var(--color-brand)]" aria-label="Rendimiento anual" />
        </label>
      </section>

      {base && t > 0 && (
        <section className="rise rounded-3xl border border-brand/25 p-5 hero-card">
          {base.weeks === 0 ? (
            <p className="flex items-center gap-2 font-display text-xl font-bold">¡Ya llegaste a tu meta! <Glyph k="🎉" size={24} /></p>
          ) : base.weeks === null ? (
            <p className="text-sm">Con ese aporte no se llega en 30 años. Sube el aporte o el rendimiento.</p>
          ) : (
            <>
              <p className="text-sm text-muted">Llegas en</p>
              <p className="pop font-display text-4xl font-bold">{human(base.weeks)}</p>
              <p className="mt-1 text-sm text-muted">hacia el {arrival && dateFmt.format(arrival)}</p>
              {saved > 0 && (
                <p className="mt-4 rounded-2xl bg-income/15 p-3 text-sm text-income">
                  Si aportas <b>20% más</b> ({formatCop(Math.round(per === 'week' ? num(amount) * 1.2 : num(amount) * 1.2))} {per === 'week' ? 'a la semana' : 'al mes'}), llegas <b>{human(saved)}</b> antes.
                </p>
              )}
            </>
          )}
          <div className="mt-4 h-36">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={base.series.filter((_, i) => i % step === 0 || i === base.series.length - 1)} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="sim" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-brand-soft)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--color-brand-soft)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="w" hide />
                <YAxis hide domain={[0, Math.max(t, ...base.series.map((s) => s.v))]} />
                <ReferenceLine y={t} stroke="#2dd4a0" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="v" stroke="var(--color-brand-soft)" strokeWidth={2} fill="url(#sim)" isAnimationActive />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center text-[11px] text-muted">La línea verde es tu meta. Es una simulación, no una promesa de rendimiento.</p>
        </section>
      )}
      <Helpful feature="simulator" />
    </SubPage>
  )
}
