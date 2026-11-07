import { collection, deleteDoc, doc, onSnapshot, updateDoc, type Timestamp } from 'firebase/firestore'
import { Ear, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { fs } from '../lib/firebase'
import { FEATURE_LABEL, IDEA_STATUS, REPORT_KINDS, type Feature, type Idea, type IdeaStatus, type Report, type ReportStatus } from '../lib/listen'
import { Glyph } from './Glyph'

interface PulseRow {
  id: string
  name: string
  month: string
  nps: number
  why: string
}

type Tab = 'reports' | 'ideas' | 'pulse' | 'signals'
const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const ts = (t?: Timestamp | null) => (t?.toMillis ? dateFmt.format(t.toMillis()) : '')
const STATUS_LABEL: Record<ReportStatus, string> = { new: 'Nuevo', seen: 'Visto', resolved: 'Resuelto' }
const STATUS_TONE: Record<ReportStatus, string> = { new: 'bg-expense/15 text-expense', seen: 'bg-warn/15 text-warn', resolved: 'bg-income/15 text-income' }

/** Panel del admin para escuchar a los usuarios: reportes (con respuesta), ideas votadas, pulso mensual y pulgares. */
export function AdminListen() {
  const [tab, setTab] = useState<Tab>('reports')
  const [reports, setReports] = useState<Report[]>([])
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [pulses, setPulses] = useState<PulseRow[]>([])
  const [signals, setSignals] = useState<Partial<Record<Feature, number>>[]>([])

  useEffect(() => {
    const fail = () => undefined
    const u1 = onSnapshot(collection(fs, 'reports'), (s) => setReports(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Report, 'id'>) })).sort((a, z) => (z.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))), fail)
    const u2 = onSnapshot(collection(fs, 'ideas'), (s) => setIdeas(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Idea, 'id'>) })).sort((a, z) => z.votes - a.votes)), fail)
    const u3 = onSnapshot(collection(fs, 'pulses'), (s) => setPulses(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PulseRow, 'id'>) }))), fail)
    const u4 = onSnapshot(collection(fs, 'signals'), (s) => setSignals(s.docs.map((d) => d.data() as Partial<Record<Feature, number>>)), fail)
    return () => {
      u1()
      u2()
      u3()
      u4()
    }
  }, [])

  const fresh = reports.filter((r) => r.status === 'new').length
  const tabs: { id: Tab; label: string; n?: number }[] = [
    { id: 'reports', label: 'Reportes', n: fresh },
    { id: 'ideas', label: 'Ideas', n: ideas.filter((i) => i.status === 'new').length },
    { id: 'pulse', label: 'Pulso' },
    { id: 'signals', label: 'Pulgares' },
  ]

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Ear size={16} className="text-brand-soft" /> Escuchar a los usuarios
      </h2>
      <div role="tablist" className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-elevated p-1 text-xs font-semibold">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`relative rounded-xl py-2 ${tab === t.id ? 'bg-brand text-white' : 'text-muted'}`}>
            {t.label}
            {!!t.n && <span className="ml-1 rounded-full bg-warn px-1.5 text-[10px] font-bold text-bg">{t.n}</span>}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {tab === 'reports' && <ReportsTab reports={reports} />}
        {tab === 'ideas' && <IdeasTab ideas={ideas} />}
        {tab === 'pulse' && <PulseTab pulses={pulses} />}
        {tab === 'signals' && <SignalsTab signals={signals} />}
      </div>
    </section>
  )
}

function ReportsTab({ reports }: { reports: Report[] }) {
  if (reports.length === 0) return <p className="text-sm text-muted">Aún no hay reportes. Cuando alguien cuente un problema, lo verás aquí con sus datos técnicos.</p>
  return (
    <ul className="space-y-3">
      {reports.slice(0, 30).map((r) => (
        <ReportItem key={r.id} r={r} />
      ))}
    </ul>
  )
}

function ReportItem({ r }: { r: Report }) {
  const [reply, setReply] = useState(r.reply ?? '')
  const [tech, setTech] = useState(false)
  const [busy, setBusy] = useState(false)
  let ctx: Record<string, unknown> | null = null
  try {
    ctx = r.context ? (JSON.parse(r.context) as Record<string, unknown>) : null
  } catch {
    ctx = null
  }
  const setStatus = (status: ReportStatus) => void updateDoc(doc(fs, 'reports', r.id), { status })

  return (
    <li className="rounded-2xl border border-line bg-elevated p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-semibold ${STATUS_TONE[r.status] ?? STATUS_TONE.new}`}>{STATUS_LABEL[r.status] ?? 'Nuevo'}</span>
        <span className="font-semibold">{REPORT_KINDS.find((k) => k.id === r.kind)?.label}</span>
        <span className="text-muted">
          {r.name} · {ts(r.createdAt)}
        </span>
      </div>
      <p className="mt-1.5 text-sm leading-snug">{r.text}</p>
      {ctx && (
        <>
          <button onClick={() => setTech(!tech)} className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-brand-soft">
            {tech ? 'Ocultar datos técnicos' : 'Ver datos técnicos'}
          </button>
          {tech && <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-surface p-2.5 text-xs leading-snug text-muted">{JSON.stringify(ctx, null, 2)}</pre>}
        </>
      )}
      <textarea value={reply} onChange={(e) => setReply(e.target.value.slice(0, 600))} rows={2} placeholder="Escribe una respuesta para esta persona" aria-label="Respuesta" className="mt-2 w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-brand" />
      <div className="mt-1.5 flex flex-wrap gap-2 text-xs font-semibold">
        <button
          disabled={!reply.trim() || busy}
          onClick={async () => {
            setBusy(true)
            await updateDoc(doc(fs, 'reports', r.id), { reply: reply.trim(), repliedAt: Date.now(), status: 'resolved' }).catch(() => undefined)
            setBusy(false)
          }}
          className="rounded-full bg-brand px-3 py-1.5 text-white disabled:bg-surface disabled:text-muted"
        >
          Responder y resolver
        </button>
        {r.status === 'new' && (
          <button onClick={() => setStatus('seen')} className="rounded-full bg-surface px-3 py-1.5">
            Marcar visto
          </button>
        )}
        {r.status !== 'resolved' && (
          <button onClick={() => setStatus('resolved')} className="rounded-full bg-surface px-3 py-1.5">
            Resuelto
          </button>
        )}
        <button aria-label="Borrar reporte" onClick={() => void deleteDoc(doc(fs, 'reports', r.id))} className="ml-auto rounded-full bg-surface px-2.5 py-1.5 text-muted">
          <Trash2 size={13} />
        </button>
      </div>
    </li>
  )
}

function IdeasTab({ ideas }: { ideas: Idea[] }) {
  if (ideas.length === 0) return <p className="text-sm text-muted">Aún no hay ideas. Los usuarios las proponen en Más → Ayuda y comentarios → Buzón de ideas.</p>
  return (
    <ul className="space-y-2.5">
      {ideas.map((i) => (
        <li key={i.id} className="flex items-start gap-3 rounded-2xl border border-line bg-elevated p-3">
          <span className="tabular flex w-11 shrink-0 flex-col items-center rounded-xl bg-surface py-1.5 text-sm font-bold">
            {i.votes}
            <span className="text-xs font-normal text-muted">votos</span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-snug">{i.text}</p>
            <p className="mt-0.5 text-xs text-muted">
              {i.name} · {ts(i.createdAt)}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <select value={i.status} onChange={(e) => void updateDoc(doc(fs, 'ideas', i.id), { status: e.target.value as IdeaStatus })} aria-label="Estado de la idea" className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-semibold outline-none">
                {(Object.keys(IDEA_STATUS) as IdeaStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {IDEA_STATUS[s].label}
                  </option>
                ))}
              </select>
              <button aria-label="Borrar idea" onClick={() => void deleteDoc(doc(fs, 'ideas', i.id))} className="ml-auto text-muted">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function PulseTab({ pulses }: { pulses: PulseRow[] }) {
  const calc = (list: PulseRow[]) => {
    const n = list.length
    if (!n) return null
    const promoters = list.filter((p) => p.nps >= 9).length
    const detractors = list.filter((p) => p.nps <= 6).length
    return { n, nps: Math.round(((promoters - detractors) / n) * 100), avg: Math.round((list.reduce((s, p) => s + p.nps, 0) / n) * 10) / 10 }
  }
  const all = calc(pulses)
  const months = useMemo(() => [...new Set(pulses.map((p) => p.month))].sort().slice(-6), [pulses])
  const comments = pulses.filter((p) => p.why).sort((a, z) => z.month.localeCompare(a.month)).slice(0, 8)

  if (!all) return <p className="text-sm text-muted">El pulso sale una vez al mes a quien ya lleva dos semanas usando la app. Cuando respondan, verás tu NPS aquí.</p>
  return (
    <>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="NPS" value={String(all.nps)} tone={all.nps >= 30 ? 'text-income' : all.nps >= 0 ? 'text-warn' : 'text-expense'} />
        <Stat label="Nota media" value={`${all.avg}/10`} />
        <Stat label="Respuestas" value={String(all.n)} />
      </div>
      <p className="mt-2 text-xs text-muted">NPS = % que dio 9 o 10 menos % que dio 0 a 6. Arriba de 0 es bueno; arriba de 30, muy bueno.</p>
      {months.length > 1 && (
        <ul className="mt-3 divide-y divide-line text-sm">
          {months.map((m) => {
            const c = calc(pulses.filter((p) => p.month === m))!
            return (
              <li key={m} className="flex justify-between py-1.5">
                <span className="text-muted">{m}</span>
                <span className="tabular font-semibold">
                  NPS {c.nps} · nota {c.avg} · {c.n} resp.
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {comments.length > 0 && (
        <ul className="mt-3 space-y-2">
          {comments.map((p) => (
            <li key={p.id} className="rounded-xl bg-elevated p-2.5 text-xs">
              <b>{p.name}</b> <span className="text-muted">({p.nps}/10):</span> {p.why}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function SignalsTab({ signals }: { signals: Partial<Record<Feature, number>>[] }) {
  const features = Object.keys(FEATURE_LABEL) as Feature[]
  const rows = features.map((f) => {
    const up = signals.filter((s) => s[f] === 1).length
    const down = signals.filter((s) => s[f] === -1).length
    return { f, up, down, total: up + down }
  })
  if (rows.every((r) => r.total === 0)) return <p className="text-sm text-muted">Los usuarios pueden dar un pulgar ("¿Te sirvió esto?") en el Coach, Mi ingreso, el Simulador y más. Aquí verás qué funciona.</p>
  return (
    <ul className="divide-y divide-line">
      {rows.map(({ f, up, down, total }) => (
        <li key={f} className="flex items-center gap-3 py-2 text-sm">
          <span className="flex-1">{FEATURE_LABEL[f]}</span>
          {total === 0 ? (
            <span className="text-xs text-muted">sin votos</span>
          ) : (
            <>
              <span className="tabular inline-flex items-center gap-1 text-income"><Glyph k="👍" size={14} /> {up}</span>
              <span className="tabular inline-flex items-center gap-1 text-expense"><Glyph k="👎" size={14} /> {down}</span>
              <span className="tabular w-10 text-right font-semibold">{Math.round((up / total) * 100)}%</span>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

function Stat({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-elevated p-2.5">
      <p className="text-xs text-muted">{label}</p>
      <p className={`tabular font-display text-lg font-bold ${tone}`}>{value}</p>
    </div>
  )
}
