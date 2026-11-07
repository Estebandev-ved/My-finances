import { Share2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { moodFromScore, UserAvatar } from '../components/UserAvatar'
import { LoadingScene } from '../components/LoadingScene'
import { useAvatar } from '../lib/avatar'
import { useCoach } from '../lib/coach'
import { formatCop } from '../lib/format'
import { useGame } from '../lib/game'
import { shareText } from '../lib/share'
import { useCountUp } from '../lib/useCountUp'
import { useWrapped, type Wrapped } from '../lib/wrapped'
import { nowMs } from '../lib/clock'
import { Glyph } from '../components/Glyph'

const BACKS = [
  'linear-gradient(160deg,#3a090f 0%,#16161a 80%)',
  'linear-gradient(160deg,#0f2f4a 0%,#16161a 80%)',
  'linear-gradient(160deg,#3b1f5e 0%,#16161a 80%)',
  'linear-gradient(160deg,#4a2a08 0%,#16161a 80%)',
  'linear-gradient(160deg,#0c3b30 0%,#16161a 80%)',
  'linear-gradient(160deg,#3a090f 0%,#16161a 80%)',
]
const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const rangeFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })

/** "Tu semana en 5 datos": historias deslizables con lo más importante de tus últimos 7 días. */
export function WrappedPage() {
  const navigate = useNavigate()
  const w = useWrapped()
  const game = useGame()
  const coach = useCoach()
  const { cfg } = useAvatar()
  const scroller = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  const close = () => navigate('/', { replace: true })
  const onScroll = () => {
    const el = scroller.current
    if (el) setActive(Math.round(el.scrollLeft / el.clientWidth))
  }

  if (!w || !game) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg">
        <LoadingScene kind="count" label="Preparando tu semana…" />
      </div>
    )
  }

  const now = nowMs()
  const range = `${rangeFmt.format(now - 6 * 86_400_000)} – ${rangeFmt.format(now)}`
  const empty = w.txCount === 0
  const slides = empty ? 1 : 6
  const share = () => void shareText(`Mi semana en Myfinance (${range}): gasté ${formatCop(w.spent)}, anoté ${w.daysLogged} de 7 días y llevo ${game.streak} de racha`)

  return (
    <div className="fixed inset-0 z-50 bg-bg text-white">
      <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-1.5 px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 12px)' }}>
        {Array.from({ length: slides }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= active ? 'bg-white' : 'bg-white/25'}`} />
        ))}
        <button aria-label="Cerrar" onClick={close} className="ml-2 flex size-8 items-center justify-center rounded-full bg-white/15">
          <X size={16} />
        </button>
      </div>

      <div ref={scroller} onScroll={onScroll} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {empty ? (
          <Slide back={BACKS[0]}>
            <Glyph k="🦊" size={56} className="mx-auto" />
            <p className="mt-4 font-display text-2xl font-bold">Esta semana aún no hay datos</p>
            <p className="mt-2 text-sm text-white/70">Anota tus gastos unos días y vuelve: te armo tu resumen.</p>
            <button onClick={close} className="mt-6 rounded-2xl bg-white px-6 py-3 font-display font-bold text-black">
              Volver
            </button>
          </Slide>
        ) : (
          <>
            <Slide back={BACKS[0]} on={active === 0}>
              <div className="pop">
                <UserAvatar config={cfg} size={140} mood={moodFromScore(coach?.score ?? 60)} level={game.level} animate />
              </div>
              <p className="rise mt-6 font-display text-3xl font-bold leading-tight">Tu semana en Myfinance</p>
              <p className="rise mt-2 text-sm text-white/70" style={{ animationDelay: '120ms' }}>
                {range}
              </p>
              <p className="mt-10 animate-pulse text-xs text-white/60">Desliza →</p>
            </Slide>
            <Slide back={BACKS[1]} on={active === 1}>
              <SpentSlide w={w} on={active === 1} />
            </Slide>
            <Slide back={BACKS[2]} on={active === 2}>
              <TopSlide w={w} />
            </Slide>
            <Slide back={BACKS[3]} on={active === 3}>
              <p className="text-sm text-white/70">Tu día más caro fue</p>
              <p className="pop mt-2 font-display text-4xl font-bold">{w.priciestDay?.label ?? '—'}</p>
              {w.priciestDay && <p className="tabular mt-1 text-xl text-white/85">{formatCop(w.priciestDay.amount)}</p>}
              {w.biggest && (
                <div className="rise mt-8 rounded-2xl bg-white/10 px-5 py-4" style={{ animationDelay: '250ms' }}>
                  <p className="text-xs text-white/65">Tu gasto más grande</p>
                  <p className="mt-1 text-lg font-semibold">{w.biggest.label}</p>
                  <p className="tabular text-white/85">{formatCop(w.biggest.amount)}</p>
                </div>
              )}
            </Slide>
            <Slide back={BACKS[4]} on={active === 4}>
              <p className="text-sm text-white/70">Anotaste</p>
              <p className="pop mt-1 font-display text-6xl font-bold">
                {w.daysLogged}
                <span className="text-2xl text-white/60"> de 7 días</span>
              </p>
              <div className="mt-6 flex gap-2">
                {w.days.map((d, i) => (
                  <span key={i} className={`pop flex size-9 items-center justify-center rounded-full text-xs font-bold ${d ? 'bg-income text-black' : 'bg-white/15 text-white/60'}`} style={{ animationDelay: `${i * 90}ms` }}>
                    {DAYS[(new Date(now - (6 - i) * 86_400_000).getDay() + 6) % 7]}
                  </span>
                ))}
              </div>
              <p className="rise mt-8 text-lg" style={{ animationDelay: '500ms' }}>
                <Glyph k="🔥" size={18} className="mr-1 inline align-[-3px]" />Racha: <b>{game.streak}</b> {game.streak === 1 ? 'día' : 'días'}
              </p>
            </Slide>
            <Slide back={BACKS[5]} on={active === 5}>
              <p className="text-sm text-white/70">Tu consejo de la semana</p>
              <p className="pop mt-3 font-display text-2xl font-bold leading-tight">{coach?.insights[0]?.title ?? '¡Sigue anotando!'}</p>
              <p className="mt-3 max-w-xs text-sm leading-snug text-white/80">{coach?.insights[0]?.body ?? 'Mientras más anotes, mejores consejos te doy.'}</p>
              <div className="mt-8 flex w-full max-w-xs flex-col gap-2.5">
                <button onClick={share} className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 font-display font-bold text-black active:scale-[0.98]">
                  <Share2 size={16} /> Compartir mi semana
                </button>
                <button onClick={close} className="rounded-2xl bg-white/15 py-3 text-sm font-semibold">
                  Volver
                </button>
              </div>
            </Slide>
          </>
        )}
      </div>
    </div>
  )
}

function Slide({ back, children, on = true }: { back: string; children: React.ReactNode; on?: boolean }) {
  // La key hace que el contenido se anime de nuevo cada vez que la historia queda a la vista
  return (
    <section className="flex h-full w-full shrink-0 snap-center flex-col items-center justify-center px-8 text-center" style={{ background: back }}>
      <div key={String(on)} className="flex flex-col items-center">
        {children}
      </div>
    </section>
  )
}

function SpentSlide({ w, on }: { w: Wrapped; on: boolean }) {
  const shown = useCountUp(on ? w.spent : 0)
  return (
    <>
      <p className="text-sm text-white/70">Esta semana gastaste</p>
      <p className="tabular mt-2 font-display text-5xl font-bold">{formatCop(shown)}</p>
      <p className="mt-1 text-xs text-white/60">unos {formatCop(w.perDay)} al día</p>
      {w.change !== null ? (
        <p className={`rise mt-6 rounded-full px-4 py-2 text-sm font-semibold ${w.change <= 0 ? 'bg-income/20 text-income' : 'bg-expense/25 text-expense'}`} style={{ animationDelay: '300ms' }}>
          {w.change <= 0 ? '▼' : '▲'} {Math.abs(w.change)}% {w.change <= 0 ? 'menos' : 'más'} que la semana pasada
        </p>
      ) : (
        <p className="rise mt-6 text-sm text-white/70">Esta es tu primera semana con datos.</p>
      )}
    </>
  )
}

function TopSlide({ w }: { w: Wrapped }) {
  const [first, ...rest] = w.topCats
  if (!first) return <p className="text-lg">Esta semana no registraste gastos.</p>
  return (
    <>
      <p className="text-sm text-white/70">Lo que más pesó fue</p>
      <p className="pop mt-2 font-display text-4xl font-bold">{first.name}</p>
      <p className="tabular mt-1 text-xl text-white/85">{formatCop(first.amount)}</p>
      <p className="mt-1 text-sm text-white/65">{Math.round(first.share * 100)}% de lo que gastaste</p>
      <div className="mt-8 w-full max-w-xs space-y-3 text-left">
        {rest.map((c) => (
          <div key={c.name}>
            <div className="flex justify-between text-sm">
              <span>{c.name}</span>
              <span className="tabular text-white/80">{formatCop(c.amount)}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.max(4, Math.round(c.share * 100))}%` }} />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
