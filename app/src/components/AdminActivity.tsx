import { Activity, UserX } from 'lucide-react'
import { useMemo } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { activityReport, type ActivityRow } from '../lib/activity'

const tooltipStyle = { background: 'var(--color-surface)', color: 'var(--color-ink)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 12 }
const pct = (n: number, total: number) => (total ? `${Math.round((n / total) * 100)}%` : '—')

/** Actividad de todas las cuentas (sin mirar cifras ni tiempo de uso): quién entra, quién vuelve y quién se aleja. */
export function AdminActivity({ rows }: { rows: ActivityRow[] }) {
  const r = useMemo(() => activityReport(rows), [rows])

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Activity size={16} className="text-brand-soft" /> Actividad de todos
      </h2>
      <p className="mt-1 text-xs text-muted">De todas las cuentas, hayan aceptado compartir o no: solo fecha de registro y última vez que abrieron la app.</p>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Kpi label="Hoy" value={r.active1} sub={pct(r.active1, r.total)} />
        <Kpi label="7 días" value={r.active7} sub={pct(r.active7, r.total)} />
        <Kpi label="30 días" value={r.active30} sub={pct(r.active30, r.total)} />
      </div>
      <p className="mt-1 text-center text-[11px] text-muted">
        Personas que abrieron la app, de {r.total} registradas · nuevas: {r.new7} esta semana, {r.new30} este mes
      </p>

      <h3 className="mt-4 text-xs font-semibold text-muted">¿Cuántos vuelven? (aproximado)</h3>
      <ul className="mt-1 divide-y divide-line">
        {r.retention.map((x) => (
          <li key={x.day} className="flex justify-between py-1.5 text-sm">
            <span>
              Volvieron pasados {x.day} {x.day === 1 ? 'día' : 'días'}
              <span className="ml-1 text-[11px] text-muted">
                ({x.kept} de {x.eligible})
              </span>
            </span>
            <span className="tabular font-semibold">{x.pct === null ? '—' : `${x.pct}%`}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-4 text-xs font-semibold text-muted">Registros por día (últimos 14 días)</h3>
      <div className="mt-2 h-24" role="img" aria-label="Registros por día">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={r.signups14.map((n, d) => ({ d, n }))} margin={{ left: -30, right: 0 }}>
            <XAxis dataKey="d" hide />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 10 }} />
            <Tooltip cursor={{ fill: 'rgb(106 150 210 / 0.14)' }} contentStyle={tooltipStyle} labelFormatter={(d) => (13 - Number(d) === 0 ? 'Hoy' : `Hace ${13 - Number(d)} días`)} formatter={(v) => [String(v), 'Registros']} />
            <Bar dataKey="n" fill="var(--color-brand)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h3 className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-muted">
        <UserX size={13} className="text-warn" /> Se están alejando
      </h3>
      {r.drifting.length === 0 ? (
        <p className="mt-1 text-sm text-muted">Nadie que ya usaba la app lleva 4 días o más sin entrar.</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {r.drifting.slice(0, 10).map((d, i) => (
            <li key={`${d.name}-${i}`} className="flex justify-between py-1.5 text-sm">
              <span className="truncate">{d.name}</span>
              <span className="tabular text-muted">hace {d.daysAway} d</span>
            </li>
          ))}
        </ul>
      )}
      {r.neverBack > 0 && (
        <p className="mt-2 text-xs text-muted">
          {r.neverBack} {r.neverBack === 1 ? 'persona se registró' : 'personas se registraron'} hace 2 días o más y no volvió a entrar.
        </p>
      )}
    </section>
  )
}

function Kpi({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="rounded-2xl bg-elevated p-3">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="tabular font-display text-xl font-bold">{value}</p>
      <p className="text-[11px] text-muted">{sub}</p>
    </div>
  )
}
