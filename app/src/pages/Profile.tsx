import { CalendarDays, ChevronRight, Flame, Lock, Share2, Star, Target, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LoadingScene } from '../components/LoadingScene'
import { SubPage } from '../components/SubPage'
import { UserAvatar, moodFromScore } from '../components/UserAvatar'
import { useAvatar } from '../lib/avatar'
import { useNow } from '../lib/clock'
import { useCoach } from '../lib/coach'
import { hasHabitConsent } from '../lib/consent'
import { useFounder } from '../lib/founder'
import { formatCop } from '../lib/format'
import { useGame } from '../lib/game'
import { useProfileStats } from '../lib/profile'
import { useSession } from '../lib/session'
import { shareText } from '../lib/share'
import { useWorld } from '../lib/world'

const monthName = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
}
const dayName = (ts: number) => new Date(ts).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
const pct = (n: number | null) => (n === null ? '—' : `${n}%`)

/** Mi perfil: todas tus estadísticas en un solo lugar. Todo se calcula en tu teléfono. */
export function ProfilePage() {
  const now = useNow()
  const stats = useProfileStats(now)
  const game = useGame()
  const world = useWorld()
  const coach = useCoach()
  const founder = useFounder()
  const { cfg } = useAvatar()
  const { name, email, share } = useSession()

  if (!stats || !game || !world) {
    return (
      <SubPage title="Mi perfil">
        <LoadingScene kind="count" label="Reuniendo tus números…" />
      </SubPage>
    )
  }

  const earned = game.badges.filter((b) => b.earned).length
  const levelPct = Math.min(100, Math.round((game.xpInLevel / game.xpToNext) * 100))
  const empty = stats.movements === 0

  return (
    <SubPage title="Mi perfil">
      <section className="rise hero-card t-ink-line flex items-center gap-4 p-5">
        <UserAvatar config={cfg} size={84} mood={moodFromScore(coach?.score ?? 60)} level={game.level} animate />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl font-bold leading-tight">{name}</p>
          <p className="truncate text-xs text-muted">{email}</p>
          <p className="mt-1.5 text-[11px] font-semibold tracking-wider text-muted">
            NIVEL {game.level} · {game.levelName.toUpperCase()}
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-label="Avance al siguiente nivel" aria-valuenow={levelPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-brand" style={{ width: `${levelPct}%` }} />
          </div>
          <p className="tabular mt-1 text-xs text-muted">
            {game.xpInLevel} / {game.xpToNext} XP · {game.xp} en total
          </p>
        </div>
      </section>

      {(founder || stats.since !== null) && (
        <div className="rise flex flex-wrap gap-2">
          {founder && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-warn/30 bg-warn/10 px-3 py-1 text-xs font-semibold">
              <Star size={13} className="text-warn" /> Fundador/a · gratis de por vida
            </span>
          )}
          {stats.since !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold">
              <CalendarDays size={13} className="text-brand-soft" /> Desde el {dayName(stats.since)} · {stats.daysSince} {stats.daysSince === 1 ? 'día' : 'días'}
            </span>
          )}
        </div>
      )}

      {empty && (
        <Link to="/nuevo" className="rise t-bar block p-3.5 text-sm font-semibold">
          Anota tu primer movimiento y aquí empiezan a aparecer tus estadísticas →
        </Link>
      )}

      <section className="rise space-y-2">
        <h2 className="h-mark font-display text-base font-bold">Tu constancia</h2>
        <div className="grid grid-cols-2 gap-3">
          <Stat icon={<Flame size={14} className="text-warn" />} label="Racha actual" value={`${stats.streak} d`} />
          <Stat label="Mejor racha" value={`${stats.bestStreak} d`} />
          <Stat label="Movimientos" value={String(stats.movements)} />
          <Stat label="Días con registro" value={String(stats.activeDays)} />
        </div>
      </section>

      <section className="rise space-y-2">
        <h2 className="h-mark font-display text-base font-bold">Este mes</h2>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Ingresos" value={formatCop(stats.monthIncome)} tone="text-income" />
          <Stat label="Gastos" value={formatCop(stats.monthExpense)} tone="text-expense" />
        </div>
        <div className="t-bar t-bar-idle flex items-center gap-3 p-3.5">
          <TrendingUp size={20} className="shrink-0 text-brand-soft" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              Ahorro del mes: <span className="tabular">{pct(stats.monthRate)}</span>
            </p>
            <p className="text-xs leading-snug text-muted">
              {stats.avgRate === null ? 'Cuando tengas ingresos anotados verás tu promedio.' : `Tu promedio es ${stats.avgRate}%${stats.bestMonth ? ` y tu mejor mes fue ${monthName(stats.bestMonth)} con ${stats.bestRate}%` : ''}.`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Ingresado en total" value={formatCop(stats.totalIncome)} small />
          <Stat label="Gastado en total" value={formatCop(stats.totalExpense)} small />
        </div>
      </section>

      <section className="rise space-y-2">
        <h2 className="h-mark font-display text-base font-bold">Cómo gastas</h2>
        {stats.topCategories.length === 0 ? (
          <p className="t-bar t-bar-idle p-3.5 text-xs text-muted">Aún no hay gastos en los últimos 30 días.</p>
        ) : (
          <div className="t-bar t-bar-idle space-y-3 p-3.5">
            <p className="text-xs text-muted">
              En promedio gastas <span className="tabular font-semibold text-ink">{formatCop(stats.dailySpend)}</span> al día. Lo que más pesa (30 días):
            </p>
            {stats.topCategories.map((c) => (
              <div key={c.category}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-semibold">{c.category}</span>
                  <span className="tabular shrink-0 text-xs text-muted">
                    {formatCop(c.amount)} · {c.pct}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${c.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
        {(stats.priciestWeekday || stats.biggestExpense) && (
          <ul className="space-y-1 px-1 text-xs text-muted">
            {stats.priciestWeekday && (
              <li>
                El día que más gastas: <span className="font-semibold text-ink">{stats.priciestWeekday}</span>.
              </li>
            )}
            {stats.biggestExpense && (
              <li>
                Tu gasto más grande: <span className="tabular font-semibold text-ink">{formatCop(stats.biggestExpense.amount)}</span> en {stats.biggestExpense.category} ({dayName(stats.biggestExpense.date)}).
              </li>
            )}
          </ul>
        )}
      </section>

      <section className="rise space-y-2">
        <h2 className="h-mark font-display text-base font-bold">Metas</h2>
        <Link to="/mas/metas" className="t-bar t-bar-idle flex items-center gap-3 p-3.5">
          <Target size={20} className="shrink-0 text-brand-soft" />
          <div className="min-w-0 flex-1">
            {stats.goals.total === 0 ? (
              <p className="text-sm font-semibold">Aún no tienes metas. Crea la primera.</p>
            ) : (
              <>
                <p className="text-sm font-semibold">
                  {stats.goals.done} de {stats.goals.total} cumplidas · <span className="tabular">{formatCop(stats.goals.saved)}</span> apartados
                </p>
                {stats.goals.pct !== null && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${stats.goals.pct}%` }} />
                  </div>
                )}
              </>
            )}
          </div>
          <ChevronRight size={18} className="text-muted" />
        </Link>
      </section>

      <section className="rise space-y-2">
        <h2 className="h-mark font-display text-base font-bold">Logros y mundo</h2>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Insignias" value={`${earned}/${game.badges.length}`} small />
          <Stat label="Lecciones" value={String(game.lessonsDone)} small />
          <Stat label="Etapa" value={`${world.stage.id}`} small />
        </div>
        <p className="px-1 text-xs text-muted">
          Tu mundo está en «{world.stage.name}» con un patrimonio de <span className="tabular font-semibold text-ink">{formatCop(world.net)}</span>.
        </p>
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
          <Link to="/mas/logros" className="rounded-2xl border border-line bg-surface py-2.5 active:bg-elevated">Logros</Link>
          <Link to="/mas/mundo" className="rounded-2xl border border-line bg-surface py-2.5 active:bg-elevated">Mi mundo</Link>
          <Link to="/resumen" className="rounded-2xl border border-line bg-surface py-2.5 active:bg-elevated">Mi semana</Link>
        </div>
      </section>

      <section className="rise t-bar t-bar-idle space-y-1.5 p-3.5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Lock size={15} className="text-brand-soft" /> Tus números son tuyos
        </p>
        <p className="text-xs leading-snug text-muted">
          Todo lo de esta pantalla se calcula en tu teléfono.{' '}
          {share
            ? `Al grupo solo le llegan cifras resumen${hasHabitConsent() ? ' y datos de hábito (nivel, racha, ocupación)' : ''}, nunca tus movimientos ni notas.`
            : 'No compartes nada con el grupo.'}{' '}
          <Link to="/mas/ajustes" className="font-semibold text-brand-soft">
            Cambiar en Ajustes
          </Link>
        </p>
      </section>

      <button onClick={() => void shareText(`Voy en nivel ${game.level} (${game.levelName}), con ${stats.streak} días de racha y ${earned} insignias en Myfinance`)} className="rise flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 text-sm font-semibold active:bg-elevated">
        <Share2 size={16} className="text-brand-soft" /> Compartir mi progreso
      </button>
    </SubPage>
  )
}

function Stat({ icon, label, value, tone = '', small }: { icon?: React.ReactNode; label: string; value: string; tone?: string; small?: boolean }) {
  return (
    <div className="t-big p-3 text-center">
      <p className="flex items-center justify-center gap-1 text-xs text-muted">
        {icon}
        {label}
      </p>
      <p className={`tabular mt-1 font-display font-bold ${small ? 'text-base' : 'text-lg'} ${tone}`}>{value}</p>
    </div>
  )
}
