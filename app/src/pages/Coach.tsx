import { Bot, CheckCircle2, Compass, Lightbulb, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SpeechBubble } from '../components/Character'
import { SubPage } from '../components/SubPage'
import { BenchmarkCard, RecurringCard } from '../components/CoachExtras'
import { Helpful } from '../components/Helpful'
import { MoodRadarCard } from '../components/MoodRadarCard'
import { LoadingScene } from '../components/LoadingScene'
import { SkelCard } from '../components/Skeletons'
import { askAiCoach, hasAiConsent, setAiConsent } from '../lib/ai'
import { useCoach, type CoachReport, type Tone } from '../lib/coach'
import { formatCop } from '../lib/format'

const TONE: Record<Tone, { icon: LucideIcon; text: string; box: string }> = {
  good: { icon: CheckCircle2, text: 'text-income', box: 't-bar t-bar-income' },
  tip: { icon: Lightbulb, text: 'text-brand-soft', box: 't-bar t-bar-tip' },
  warn: { icon: Compass, text: 'text-warn', box: 't-bar t-bar-warn' },
  bad: { icon: Compass, text: 'text-expense', box: 't-bar t-bar-expense' },
}

export function CoachPage() {
  const coach = useCoach()

  return (
    <SubPage title="Coach">
      {!coach ? (
        <div className="space-y-3">
          <SkelCard height={112} />
          <SkelCard height={160} />
        </div>
      ) : (
        <>
          <div className="rise">
            <SpeechBubble name="rufo">
              {coach.enough ? (
                <>
                  {coach.insights[0]?.tone === 'good' ? 'Miré tus movimientos y hay cosas buenas. ' : 'Miré tus movimientos de este ciclo. '}
                  Todo sale de tus propios números, y lo que toca ajustar lo vemos juntos, paso a paso.
                </>
              ) : (
                <>Aún tengo pocos datos tuyos. Anota tus gastos unos días y te cuento en qué se te va la plata.</>
              )}
            </SpeechBubble>
          </div>

          <section className="rise t-ink-line p-5 hero-card" style={{ animationDelay: '60ms' }}>
            <div className="flex items-center justify-between text-xs font-medium tracking-wider text-muted">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={14} /> SALUD DE TU PLATA
              </span>
              <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] text-ink">{coach.level}</span>
            </div>
            {coach.enough ? (
              <>
                <p className="tabular mt-2 font-display text-[44px] font-bold leading-none">
                  {coach.score}
                  <span className="text-lg text-muted"> / 100</span>
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-elevated">
                  <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${coach.score}%` }} />
                </div>
                <p className="mt-2 text-[11px] text-muted">Suma lo que ahorras, cómo va tu ciclo y qué tanto anotas. Sube con cada día que anotas y cada peso que apartas.</p>
              </>
            ) : (
              <p className="mt-2 flex items-start gap-2 text-sm text-ink/85">
                <Sparkles size={18} className="mt-0.5 shrink-0 text-brand-soft" />
                Todavía no te califico: necesito unos días de movimientos para que el número sea justo contigo.
              </p>
            )}
          </section>

          {coach.enough && (
            <section className="rise grid grid-cols-2 gap-3" style={{ animationDelay: '120ms' }}>
              <div className={`t-big p-4 ${coach.balanceProjected !== null && coach.balanceProjected < 0 ? 't-big-expense' : 't-big-income'}`}>
                <p className="text-xs text-muted">Cierras el mes con</p>
                <p className={`tabular mt-1 font-display text-lg font-bold ${coach.balanceProjected !== null && coach.balanceProjected < 0 ? 'text-expense' : 'text-income'}`}>
                  {coach.balanceProjected === null ? '—' : formatCop(coach.balanceProjected)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">si sigues a este ritmo</p>
              </div>
              <div className="t-big t-big-warn p-4">
                <p className="text-xs text-muted">Puedes gastar por día</p>
                <p className="tabular mt-1 font-display text-lg font-bold">{coach.perDay === null ? '—' : formatCop(Math.max(0, Math.round(coach.perDay / 1000) * 1000))}</p>
                <p className="mt-0.5 text-[11px] text-muted">{coach.daysLeft > 0 ? `en los ${coach.daysLeft} días que faltan` : 'hoy es el último día'}</p>
              </div>
            </section>
          )}

          <section className="rise space-y-3" style={{ animationDelay: '180ms' }}>
            <h2 className="h-mark font-display text-base font-bold">Mis consejos</h2>
            {coach.insights.length === 0 ? (
              <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted">Todo en orden por ahora. Sigue anotando y te aviso si algo cambia.</p>
            ) : (
              coach.insights.map((i) => {
                const { icon: Icon, text, box } = TONE[i.tone]
                return (
                  <article key={i.id} className={`p-4 ${box}`}>
                    <div className="flex items-start gap-3">
                      <Icon size={20} className={`mt-0.5 shrink-0 ${text}`} />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-[15px] font-bold leading-tight">{i.title}</h3>
                        <p className="mt-1 text-sm leading-snug text-ink/85">{i.body}</p>
                        {i.to && i.cta && (
                          <Link to={i.to} className={`mt-2 inline-block text-xs font-semibold ${text}`}>
                            {i.cta} →
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })
            )}
          </section>

          {coach.topCategories.length > 0 && (
            <section className="rise" style={{ animationDelay: '240ms' }}>
              <h2 className="mb-2 font-display text-base font-bold">En qué se va tu plata</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {coach.topCategories.map((c) => (
                  <li key={c.name} className="px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{c.name}</span>
                      <span className="tabular text-sm font-semibold">{formatCop(c.amount)}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(3, Math.round(c.share * 100))}%` }} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {Math.round(c.share * 100)}% de tus gastos{c.prev > 0 ? ` · mes pasado ${formatCop(c.prev)}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Helpful feature="coach" />

          {coach.enough && <BenchmarkCard report={coach} />}
          <RecurringCard />
          <MoodRadarCard />
          {coach.enough && <AiAdvice report={coach} />}

          <p className="text-center text-[11px] text-muted">Los consejos de arriba se calculan en tu teléfono. Esto es educación financiera, no asesoría de inversión.</p>
        </>
      )}
    </SubPage>
  )
}

/** Consejos redactados por IA a partir de un resumen del mes. Solo se envía si la persona lo acepta. */
function AiAdvice({ report }: { report: CoachReport }) {
  const [consent, setConsent] = useState(hasAiConsent)
  const [asking, setAsking] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const ask = async () => {
    setAsking(true)
    setError('')
    try {
      setText(await askAiCoach(report))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo pedir el consejo.')
    } finally {
      setAsking(false)
    }
  }

  return (
    <section className="rise t-ink p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Bot size={18} className="text-brand-soft" /> Coach con IA
      </h2>
      {!consent ? (
        <>
          <p className="mt-1 text-sm text-ink/85">Pídele a una IA un consejo más personal sobre tu mes.</p>
          <p className="mt-2 rounded-xl bg-elevated p-3 text-[11px] leading-snug text-muted">
            Para hacerlo se envía <b>un resumen</b>: tus ingresos y gastos del mes, el monto y nombre de tus categorías principales, y porcentajes de tus metas y deudas. <b>No</b> se envían movimientos sueltos, notas, lugares, fotos ni nombres de personas. Puedes apagarlo cuando quieras.
          </p>
          <button
            onClick={() => {
              setAiConsent(true)
              setConsent(true)
              void ask()
            }}
            className="mt-3 w-full rounded-2xl bg-brand py-3 font-display text-sm font-bold text-white active:scale-[0.98]"
          >
            Acepto, dame un consejo
          </button>
        </>
      ) : (
        <>
          {text ? (
            <p className="mt-2 whitespace-pre-line text-sm leading-snug text-ink/90">{text}</p>
          ) : (
            <p className="mt-1 text-sm text-ink/85">Un consejo redactado con tus números de este mes.</p>
          )}
          {asking && <LoadingScene kind="think" compact />}
          {error && (
            <p role="alert" className="mt-2 text-sm text-warn">
              {error}
            </p>
          )}
          <div className="mt-3 flex items-center gap-3">
            <button onClick={() => void ask()} disabled={asking} className="flex-1 rounded-2xl bg-brand py-3 font-display text-sm font-bold text-white disabled:opacity-60 active:scale-[0.98]">
              {asking ? 'Pensando…' : text ? 'Pedir otro' : 'Pedir consejo'}
            </button>
            <button
              onClick={() => {
                setAiConsent(false)
                setConsent(false)
                setText('')
                setError('')
              }}
              className="text-xs text-muted underline"
            >
              Dejar de enviar
            </button>
          </div>
        </>
      )}
    </section>
  )
}
