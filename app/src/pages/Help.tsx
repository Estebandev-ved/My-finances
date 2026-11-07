import { Bug, CheckCircle2, Clock, Lightbulb, MessageCircleReply } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/Scenes'
import { ReportSheet } from '../components/ReportSheet'
import { SkelList } from '../components/Skeletons'
import { SubPage } from '../components/SubPage'
import { markRepliesSeen, REPORT_KINDS, useMyReports, type ReportStatus } from '../lib/listen'
import { useSession } from '../lib/session'

const STATUS: Record<ReportStatus, { label: string; icon: typeof Clock; tone: string }> = {
  new: { label: 'Recibido', icon: Clock, tone: 'text-muted' },
  seen: { label: 'Lo estamos viendo', icon: Clock, tone: 'text-warn' },
  resolved: { label: 'Resuelto', icon: CheckCircle2, tone: 'text-income' },
}

const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })

/** Ayuda y comentarios: contar un problema, ver las respuestas del equipo y entrar al buzón de ideas. */
export function HelpPage() {
  const session = useSession()
  const reports = useMyReports(session.uid)
  const [open, setOpen] = useState(false)

  // Al entrar aquí se dan por vistas las respuestas del equipo
  useEffect(() => {
    if (reports) markRepliesSeen()
  }, [reports])

  return (
    <SubPage title="Ayuda y comentarios">
      <p className="rise text-sm text-muted">Esta app la estamos construyendo contigo. Si algo falla, no se entiende o se te ocurre algo, cuéntanoslo: lo leemos todo.</p>

      <button onClick={() => setOpen(true)} className="rise flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left active:bg-elevated">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-elevated text-brand-soft">
          <Bug size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-base font-bold">Contarnos un problema</span>
          <span className="block text-[11px] text-muted">Algo falló, algo es confuso o quieres decirnos algo</span>
        </span>
      </button>

      <Link to="/mas/ideas" className="rise flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 active:bg-elevated">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-elevated text-brand-soft">
          <Lightbulb size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-base font-bold">Buzón de ideas</span>
          <span className="block text-[11px] text-muted">Propón lo que quieres y vota lo que más te sirva</span>
        </span>
      </Link>

      <section className="rise space-y-2">
        <h2 className="h-mark font-display text-base font-bold">Mis reportes</h2>
        {!reports ? (
          <SkelList rows={2} />
        ) : reports.length === 0 ? (
          <EmptyState who="granizo" bubble="Si algo falla, cuéntanos" title="Aún no has enviado ninguno" text="Cuando lo hagas, aquí verás cómo va y lo que te responda el equipo." action={{ label: 'Contarnos un problema', onClick: () => setOpen(true) }} />
        ) : (
          reports.map((r) => {
            const st = STATUS[r.status] ?? STATUS.new
            const Icon = st.icon
            return (
              <article key={r.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-muted">
                    {REPORT_KINDS.find((k) => k.id === r.kind)?.label} · {r.createdAt ? dateFmt.format(r.createdAt.toMillis()) : 'ahora'}
                  </span>
                  <span className={`flex items-center gap-1 font-semibold ${st.tone}`}>
                    <Icon size={13} /> {st.label}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-snug">{r.text}</p>
                {r.reply && (
                  <div className="mt-3 rounded-xl border border-brand/30 bg-brand/10 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-soft">
                      <MessageCircleReply size={13} /> Respuesta del equipo
                    </p>
                    <p className="mt-1 text-sm leading-snug">{r.reply}</p>
                  </div>
                )}
              </article>
            )
          })
        )}
      </section>

      {open && <ReportSheet onClose={() => setOpen(false)} />}
    </SubPage>
  )
}
