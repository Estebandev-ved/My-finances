import { Clock, Lightbulb, ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import { Area, AreaChart, Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { aggregateUsage, hourLabel, SCREEN_NAMES, WEEKDAYS, type Risk, type UsageRow } from '../lib/usageReport'

const tooltipStyle = { background: 'var(--color-surface)', color: 'var(--color-ink)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 12 }
const RISK_STYLE: Record<Risk, string> = { alto: 'bg-expense/15 text-expense', medio: 'bg-warn/15 text-warn', bajo: 'bg-income/15 text-income' }
const SHORT_DAYS = ['D', 'L', 'M', 'X', 'J', 'V', 'S']

const fmtMin = (m: number | null) => (m === null ? '—' : m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${m} min`)

/**
 * Uso de la app por parte del grupo: cuánto tiempo, a qué hora y qué días. Solo de quienes aceptaron compartir
 * cifras y datos de hábito. Incluye lecturas sencillas (tendencia, mejor hora para avisar, quién se está alejando).
 */
export function AdminUsage({ rows }: { rows: UsageRow[] }) {
  const r = useMemo(() => aggregateUsage(rows), [rows])

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Clock size={16} className="text-brand-soft" /> Uso de la app
      </h2>
      <p className="mt-1 flex items-start gap-1.5 text-xs text-muted">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-income" />
        Solo de las {r.n} personas que aceptaron compartir cifras y hábitos. Cuenta tiempo con la app a la vista, no qué hacen en ella.
      </p>

      {r.n === 0 ? (
        <p className="mt-3 rounded-2xl bg-elevated p-3 text-sm text-muted">Aún no hay tiempo de uso. Aparece cuando alguien con permiso de hábitos abra la app con esta versión.</p>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Kpi label="Tiempo por persona al día" value={fmtMin(r.avgPerDay)} sub="últimos 7 días" />
            <Kpi label="Veces que entra por semana" value={r.avgSessions7 === null ? '—' : String(r.avgSessions7)} sub="sesiones por persona" />
            <Kpi label="Hora con más uso" value={r.peakHour === null ? '—' : hourLabel(r.peakHour)} sub="hora de Colombia" />
            <Kpi label="Día con más uso" value={r.peakWeekday === null ? '—' : WEEKDAYS[r.peakWeekday]} sub="últimos 30 días" />
          </div>

          <h3 className="mt-4 text-xs font-semibold text-muted">¿A qué hora la usan? (minutos, últimos 30 días)</h3>
          <div className="mt-2 h-36" role="img" aria-label="Minutos de uso por hora del día">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={r.hours.map((m, h) => ({ h, m }))} margin={{ left: -24, right: 0 }}>
                <XAxis dataKey="h" axisLine={false} tickLine={false} interval={2} tickFormatter={(h) => String(h)} tick={{ fill: 'var(--color-muted)', fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 10 }} />
                <Tooltip cursor={{ fill: 'rgb(106 150 210 / 0.14)' }} contentStyle={tooltipStyle} labelFormatter={(h) => hourLabel(Number(h))} formatter={(v) => [`${v} min`, 'Uso']} />
                <Bar dataKey="m" radius={[3, 3, 0, 0]}>
                  {r.hours.map((_, h) => (
                    <Cell key={h} fill={h === r.peakHour ? 'var(--color-brand)' : 'var(--color-sky)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 grid grid-cols-4 gap-1.5 text-center">
            {r.slots.map((s) => (
              <div key={s.k} className="rounded-xl bg-elevated py-1.5">
                <p className="tabular text-sm font-bold">{s.pct}%</p>
                <p className="text-[11px] text-muted">{s.k}</p>
              </div>
            ))}
          </div>

          <h3 className="mt-4 text-xs font-semibold text-muted">¿Qué días? (minutos, últimos 30 días)</h3>
          <div className="mt-2 h-28" role="img" aria-label="Minutos de uso por día de la semana">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={r.week.map((m, d) => ({ d: SHORT_DAYS[d], m }))} margin={{ left: -24, right: 0 }}>
                <XAxis dataKey="d" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 10 }} />
                <Tooltip cursor={{ fill: 'rgb(106 150 210 / 0.14)' }} contentStyle={tooltipStyle} formatter={(v) => [`${v} min`, 'Uso']} />
                <Bar dataKey="m" fill="var(--color-sky)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <h3 className="mt-4 text-xs font-semibold text-muted">Minutos por persona al día (últimos 14 días)</h3>
          <div className="mt-2 h-28" role="img" aria-label="Tendencia de minutos por persona al día">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={r.trend} margin={{ left: -24, right: 4 }}>
                <defs>
                  <linearGradient id="usg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-brand)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--color-brand)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="d" hide />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => `Hace ${13 - Number(d)} días`} formatter={(v) => [`${v} min`, 'Promedio']} />
                <Area type="monotone" dataKey="m" stroke="var(--color-brand)" strokeWidth={2} fill="url(#usg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {r.screens.length > 0 && (
            <>
              <h3 className="mt-4 text-xs font-semibold text-muted">Dónde pasan el tiempo</h3>
              <ul className="mt-1 divide-y divide-line">
                {r.screens.map((s) => (
                  <li key={s.k} className="flex justify-between py-1.5 text-sm">
                    <span>{SCREEN_NAMES[s.k] ?? s.k}</span>
                    <span className="tabular font-semibold">{fmtMin(s.m)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3 className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-muted">
            <Lightbulb size={13} className="text-warn" /> Lo que se puede prever
          </h3>
          <ul className="mt-2 space-y-2 text-sm">
            <li className="rounded-2xl bg-elevated p-3">
              {r.change === null ? (
                'Aún no hay dos semanas de datos para ver la tendencia.'
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    {r.change >= 0 ? <TrendingUp size={14} className="text-income" /> : <TrendingDown size={14} className="text-expense" />}
                    {r.change >= 0 ? '+' : ''}
                    {r.change}% de uso
                  </span>{' '}
                  frente a la semana anterior. Si sigue así, la próxima semana serían unos <b>{fmtMin(r.forecast)}</b> por persona al día.
                </>
              )}
            </li>
            {r.peakHour !== null && (
              <li className="rounded-2xl bg-elevated p-3">
                Mejor momento para avisos y correos: <b>{hourLabel(r.peakHour)}</b>, un poco antes de que abran la app.
              </li>
            )}
            <li className="rounded-2xl bg-elevated p-3">
              {r.atRisk.length === 0 ? (
                'Nadie muestra señales de alejarse.'
              ) : (
                <>
                  <b>{r.atRisk.length}</b> {r.atRisk.length === 1 ? 'persona se está alejando' : 'personas se están alejando'} (llevan días sin entrar o usan la mitad que antes):
                  <span className="mt-1.5 flex flex-wrap gap-1.5">
                    {r.atRisk.slice(0, 8).map((u) => (
                      <span key={u.name} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${RISK_STYLE[u.risk]}`}>
                        {u.name.split(' ')[0]} · {u.risk}
                      </span>
                    ))}
                  </span>
                </>
              )}
            </li>
          </ul>

          <h3 className="mt-4 text-xs font-semibold text-muted">Por persona (últimos 7 días)</h3>
          <ul className="mt-1 divide-y divide-line">
            {r.users.map((u) => (
              <li key={u.name} className="flex items-center gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{u.name}</span>
                  <span className="block text-[11px] text-muted">
                    {u.sessions7} {u.sessions7 === 1 ? 'entrada' : 'entradas'} · pico {u.peakHour === null ? '—' : hourLabel(u.peakHour)}
                    {u.daysAway !== null && u.daysAway > 0 ? ` · hace ${u.daysAway} d` : ''}
                  </span>
                </span>
                <span className="tabular font-semibold">{fmtMin(u.perDay7)}/día</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${RISK_STYLE[u.risk]}`}>{u.risk}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-elevated p-3">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="tabular mt-0.5 font-display text-lg font-bold">{value}</p>
      <p className="text-[11px] text-muted">{sub}</p>
    </div>
  )
}
