import { Building2, Download, ShieldCheck } from 'lucide-react'
import { useMemo } from 'react'
import { allyCsv, aggregate, MIN_GROUP, type AllyRow } from '../lib/metrics'
import { formatCop } from '../lib/format'
import type { SurveySummary } from '../lib/survey'

const dash = (v: number | null, unit = '') => (v === null ? '—' : `${v}${unit}`)

function download(text: string, filename: string) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Métricas para aliados (bancos y fintechs): solo cifras agregadas y anónimas de quienes aceptaron compartir.
 * El reporte para sacar afuera exige un mínimo de personas, para que nadie sea identificable.
 */
export function AllyReport({ rows, survey }: { rows: AllyRow[]; survey?: SurveySummary }) {
  const m = useMemo(() => aggregate(rows), [rows])

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Building2 size={16} className="text-brand-soft" /> Métricas para aliados
      </h2>
      <p className="mt-1 flex items-start gap-1.5 text-xs text-muted">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-income" />
        Solo cifras agregadas de las {m.n} personas que aceptaron compartir. Sin nombres ni movimientos.
      </p>

      {m.n === 0 ? (
        <p className="mt-3 rounded-2xl bg-elevated p-3 text-sm text-muted">Cuando tus amigos acepten compartir cifras, aquí verás lo que le sirve mostrar a un banco: hábito, ahorro y mejora.</p>
      ) : (
        <>
          <Group title="Hábito y retención">
            <Row label="Activos en 7 días" value={dash(m.active7, '%')} />
            <Row label="Activos en 30 días" value={dash(m.active30, '%')} />
            <Row label="Días activos al mes" value={dash(m.avgActiveDays)} />
            <Row label="Racha promedio" value={m.avgStreak === null ? '—' : `${m.avgStreak} días`} />
            <Row label="Completan la ruta diaria (14 días)" value={dash(m.pctPath14, '%')} />
            <Row label="Días de ruta completados (promedio de 14)" value={dash(m.avgPathDays14)} />
          </Group>
          <Group title="Ahorro">
            <Row label="Ahorro promedio del mes" value={dash(m.avgRate, '%')} />
            <Row label="Ahorran 10% o más" value={dash(m.pctSave10, '%')} />
            <Row label="Ahorran 20% o más" value={dash(m.pctSave20, '%')} />
            <Row label="Gastan más de lo que ganan" value={dash(m.pctNegative, '%')} />
          </Group>
          <Group title="¿La app cambia hábitos?">
            <Row label={`Mejoran su ahorro (${m.improvedN} con 2+ meses)`} value={dash(m.pctImproved, '%')} />
            <Row label="Cambio promedio de ahorro" value={m.avgDelta === null ? '—' : `${m.avgDelta > 0 ? '+' : ''}${m.avgDelta} pts`} />
            <Row label="Salud financiera promedio" value={m.avgScore === null ? '—' : `${m.avgScore}/100`} />
          </Group>
          {survey && survey.n > 0 && (
            <Group title="Lo que dicen ellos (encuesta)">
              <Row label={`Respondieron (${survey.n})`} value={survey.n >= MIN_GROUP ? 'suficientes' : `faltan ${MIN_GROUP - survey.n}`} />
              <Row label="Dicen que cambió cómo manejan su plata" value={survey.n >= MIN_GROUP ? dash(survey.pctChanged, '%') : '—'} />
              <Row label="Utilidad de la app (1 a 5)" value={survey.n >= MIN_GROUP ? dash(survey.avgUseful) : '—'} />
            </Group>
          )}
          <Group title="Perfil">
            <Row label="Patrimonio mediano" value={m.medianNet === null ? '—' : formatCop(m.medianNet)} />
            <Row label="Dinero disponible promedio" value={m.avgLiquid === null ? '—' : formatCop(m.avgLiquid)} />
            <Row label="Tienen metas de ahorro" value={dash(m.pctWithGoals, '%')} />
          </Group>

          {m.segments.length > 0 && (
            <Group title="Por ocupación">
              {m.segments.map((s) => (
                <Row key={s.label} label={s.label} value={s.n >= MIN_GROUP ? `${s.n} · ahorro ${dash(s.avgRate, '%')}` : `menos de ${MIN_GROUP}`} />
              ))}
            </Group>
          )}

          {m.incomeSegments.length > 0 && (
            <Group title="Por cómo les entra la plata">
              {m.incomeSegments.map((s) => (
                <Row key={s.label} label={s.label} value={s.n >= MIN_GROUP ? `${s.n} · ahorro ${dash(s.avgRate, '%')}` : `menos de ${MIN_GROUP}`} />
              ))}
            </Group>
          )}

          <button
            onClick={() => download(allyCsv(m, new Date(), survey), `myfinance-reporte-aliados-${new Date().toISOString().slice(0, 10)}.csv`)}
            disabled={!m.shareable}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3 font-display text-sm font-bold text-white disabled:bg-elevated disabled:text-muted"
          >
            <Download size={16} /> Descargar reporte (Excel)
          </button>
          {!m.shareable && <p className="mt-2 text-xs text-muted">Se habilita con {MIN_GROUP} personas o más compartiendo cifras: con menos, alguien podría ser reconocible.</p>}
        </>
      )}
    </section>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <h3 className="text-xs font-semibold tracking-wider text-muted">{title.toUpperCase()}</h3>
      <dl className="mt-1 divide-y divide-line">{children}</dl>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular text-right font-semibold">{value}</dd>
    </div>
  )
}
