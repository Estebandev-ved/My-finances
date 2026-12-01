import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, Bell, CalendarCheck, ChevronDown, Eye, EyeOff, Flame, HandCoins, MessageCircleReply, Shield, Sparkles, Store, Target, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, SpeechBubble } from '../components/Character'
import { Titi, type TitiMood } from '../components/Titi'
import { CoinPreorderCard } from '../components/CoinPreorderCard'
import { FirstSteps } from '../components/FirstSteps'
import { InstallCard } from '../components/InstallCard'
import { PushCard } from '../components/PushCard'
import { WidgetPrompt } from '../components/WidgetCard'
import { MoneySplit } from '../components/MoneySplit'
import { ReloadButton } from '../components/ReloadButton'
import { RemindersSheet } from '../components/RemindersSheet'
import { db, type Tx } from '../lib/db'
import { categoryIcon } from '../lib/categoryIcons'
import { summarizeMoney } from '../lib/money'
import { PERIOD_VIEWS, periodOf, setPeriodView, useIncome } from '../lib/income'
import { debtReserve } from '../lib/debtReserve'
import { DebtReserveCard } from '../components/DebtReserveCard'
import { summarizePeriod } from '../lib/myPeriod'
import { formatCop, formatLongDate, formatSigned, relativeDay, startOfDay } from '../lib/format'
import { ApkUpdateCard } from '../components/ApkUpdateCard'
import { BackupNudge } from '../components/BackupNudge'
import { MonthCloseCard } from '../components/MonthCloseCard'
import { BankPasteCard } from '../components/BankPasteCard'
import { WorldCard } from '../components/WorldCard'
import { DailyPathCard } from '../components/DailyPathCard'
import { PulseCard } from '../components/PulseCard'
import { ReviewCard } from '../components/ReviewCard'
import { unreadReplies, useMyReports } from '../lib/listen'
import { PayCycleCard } from '../components/PayCycleCard'
import { SkelHome } from '../components/Skeletons'
import { rufoSays } from '../lib/rufo'
import { useWrapped } from '../lib/wrapped'
import { SurveyCard } from '../components/SurveyCard'
import { moodFromScore, UserAvatar } from '../components/UserAvatar'
import { useAvatar } from '../lib/avatar'
import { useCoach } from '../lib/coach'
import { SEAL_KEY, useGame, useSavedGame } from '../lib/game'
import { MicroPoll } from '../components/MicroPoll'
import { CoolerCard } from '../components/CoolerCard'
import { ComebackCard } from '../components/ComebackCard'
import { MarketTodayCard } from '../components/MarketTodayCard'
import { IncomeGrowthCard } from '../components/IncomeGrowthCard'
import { useReminders } from '../lib/reminders'
import { useFeatures, type FeatureId } from '../lib/features'
import { useSession } from '../lib/session'
import { Money } from '../components/Money'
import { useNow } from '../lib/clock'
import { Glyph } from '../components/Glyph'

const HeroChart = lazy(() => import('../components/HeroChart'))

const DAY = 86_400_000
const signed = (t: Tx) => (t.type === 'expense' ? -t.amount : t.amount)

const SHORTCUTS: { to: string; label: string; icon: LucideIcon; feature?: FeatureId }[] = [
  { to: '/nuevo?tipo=income&cat=Mesada', label: 'Mesada', icon: Wallet },
  { to: '/negocios', label: 'Ventas', icon: Store, feature: 'business' },
  { to: '/ahorro', label: 'Préstamos', icon: HandCoins, feature: 'loans' },
  { to: '/mas/metas', label: 'Metas', icon: Target, feature: 'goals' },
]

export function Home() {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const loans = useLiveQuery(() => db.loans.toArray())
  const pockets = useLiveQuery(() => db.pockets.toArray())
  const txs = useLiveQuery(() => db.transactions.orderBy('date').reverse().toArray())
  const businesses = useLiveQuery(() => db.businesses.toArray())
  const debts = useLiveQuery(() => db.debts.toArray())
  const payments = useLiveQuery(() => db.trail.where('date').above(Date.now() - 70 * DAY).toArray())
  const profile = useIncome()
  const [hidden, setHidden] = useState(false)
  const [chart, setChart] = useState(false)
  const { on: feat } = useFeatures()
  const [pendingOpen, setPendingOpen] = useState(false)
  const reminders = useReminders()
  const coach = useCoach()
  const game = useGame()
  const savedGame = useSavedGame()
  const goalCount = useLiveQuery(() => db.goals.count())
  const wrapped = useWrapped()
  const { cfg: avatarCfg, chosen: avatarChosen } = useAvatar()
  const urgent = reminders.filter((r) => r.level !== 'info').length
  const session = useSession()
  const name = session.name.split(' ')[0]
  const unread = unreadReplies(useMyReports(session.uid))

  const clock = useNow()
  const data = useMemo(() => {
    if (!accounts || !loans || !txs || !pockets) return null
    const now = clock
    const accountName = new Map(accounts.map((a) => [a.id, a.name]))
    const money = summarizeMoney(accounts, pockets, loans)
    const total = money.total

    // Patrimonio hacia atrás, semana a semana, deshaciendo los movimientos posteriores
    const series = Array.from({ length: 8 }, (_, i) => {
      const t = now - (7 - i) * 7 * DAY
      return { v: total - txs.filter((x) => x.date > t).reduce((s, x) => s + signed(x), 0) }
    })
    const monthAgo = total - txs.filter((x) => x.date > now - 30 * DAY).reduce((s, x) => s + signed(x), 0)
    const growth = monthAgo > 0 ? ((total - monthAgo) / monthAgo) * 100 : 0

    // Mi mes/quincena/semana: tu ciclo de pago, solo plata personal (lo del negocio va aparte), igual que el Coach
    const period = summarizePeriod(txs, accounts, businesses ?? [], profile, now)
    // Cuánto toca apartar para deudas en ese mismo periodo (y cuánto falta)
    const span = periodOf(profile, now)
    const reserve = debtReserve(debts ?? [], payments ?? [], { start: span.start, end: span.end })

    const yesterday = startOfDay(now - DAY)
    const yesterdaySales = txs
      .filter((x) => x.type === 'sale' && startOfDay(x.date) === yesterday)
      .reduce((s, x) => s + x.amount, 0)

    return {
      total,
      money,
      series,
      growth,
      income: period.income,
      incomeCount: period.incomeCount,
      expense: period.expense,
      oneOffExpense: period.oneOffExpense,
      word: period.word,
      reserve,
      rangeLabel: period.rangeLabel,
      thisPeriod: period.word === 'mes' ? 'Este mes' : `Esta ${period.word}`,
      business: period.business,
      yesterdaySales,
      recent: txs.slice(0, 4).map((t) => ({ ...t, account: accountName.get(t.accountId) ?? '' })),
    }
  }, [accounts, loans, txs, pockets, businesses, debts, payments, profile, clock])

  const says = rufoSays(game, coach, new Date(clock).getHours())
  // El ánimo de Tití sigue lo que pasa: de noche duerme; con la racha en peligro se preocupa (acompaña, no regaña); si ya anotaste hoy, contento
  const hourNow = new Date(clock).getHours()
  const titiMood: TitiMood = hourNow >= 23 || hourNow < 5 ? 'sleeping' : game?.streakAtRisk ? 'worried' : game?.loggedToday ? 'happy' : 'neutral'
  const shortcuts = SHORTCUTS.filter((s) => !s.feature || feat[s.feature])
  const mask = (text: string) => (hidden ? '••••••' : text)

  return (
    <div className="space-y-5">
      <header className="rise flex items-center gap-3">
        {avatarChosen ? (
          <Link to="/mas/logros" aria-label="Mis logros">
            <UserAvatar config={avatarCfg} size={52} mood={moodFromScore(coach?.score ?? 60)} level={game?.level ?? 1} animate />
          </Link>
        ) : (
          <Link to="/mas/avatar" aria-label="Crear mi avatar">
            <Avatar name="rufo" size={52} mood={titiMood} />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-bold leading-tight">¡Quiubo{name ? `, ${name}` : ''}!</h1>
          <p className="flex items-center gap-1.5 truncate whitespace-nowrap text-xs text-muted">
            {game ? (
              <>
                <span>Nivel {game.level}</span>
                {game.streak > 0 && <span>· racha {game.streak}</span>}
                {game.shields > 0 && (
                  <span className="flex items-center gap-0.5" aria-label={`${game.shields} ${game.shields === 1 ? 'escudo' : 'escudos'} de racha`}>
                    · <Shield size={12} className="text-brand-soft" />
                    {game.shields}
                  </span>
                )}
              </>
            ) : (
              formatLongDate(new Date(clock))
            )}
          </p>
        </div>
        <ReloadButton compact />
        <button aria-label={urgent ? `Pendientes: ${urgent}` : 'Pendientes'} onClick={() => setPendingOpen(true)} className="relative flex size-11 items-center justify-center rounded-full border border-line bg-surface text-muted">
          <Bell size={18} />
          {reminders.length > 0 && <span className={`absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full text-[10px] font-bold text-bg ${urgent ? 'bg-warn' : 'bg-brand-soft'}`}>{reminders.length}</span>}
        </button>
      </header>

      {!data ? (
        <SkelHome />
      ) : (
        <>
          <section className="hero-card t-ink-line rise overflow-hidden p-5" style={{ animationDelay: '60ms' }}>
            <span className="hero-dots" aria-hidden="true" />
            <div className="relative flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-xs font-medium tracking-wider text-muted">
                  <span className="flex items-center gap-1.5">
                    Saldo total
                    <button aria-label={hidden ? 'Mostrar saldo' : 'Ocultar saldo'} onClick={() => setHidden((h) => !h)}>
                      {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </span>
                </div>
                <p className="tabular mt-2 font-display text-[44px] font-bold leading-none tracking-tight">{hidden ? '••••••' : <Money value={data?.total ?? 0} />}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {game && game.streak > 0 && (
                    <Link to="/mapa" className="flex items-center gap-1 rounded-full bg-maize/15 px-2 py-0.5 text-[11px] font-semibold text-maize">
                      <Flame size={12} /> {game.streak} {game.streak === 1 ? 'día' : 'días'}
                    </Link>
                  )}
                  {savedGame.claimed.includes(SEAL_KEY) && (
                    <span className="flex items-center gap-1 rounded-full bg-maize/15 px-2 py-0.5 text-[11px] font-semibold text-maize" title="Tu cuenta tiene el sello de por vida">
                      ∞ De por vida
                    </span>
                  )}
                  <span className="flex items-center gap-1 rounded-full bg-income/15 px-2 py-0.5 text-[11px] font-semibold text-income">
                    <TrendingUp size={12} />
                    {data.growth >= 0 ? '+' : ''}
                    {data.growth.toFixed(1)}% · 30 días
                  </span>
                  <button onClick={() => setChart((v) => !v)} aria-expanded={chart} className="flex min-h-9 items-center gap-1 rounded-full border border-line/60 bg-surface/30 px-2.5 py-0.5 text-[11px] font-semibold text-brand-soft">
                    {chart ? 'Ocultar evolución' : 'Ver evolución'}
                    <ChevronDown size={12} className={`transition-transform ${chart ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>
              <div className="shrink-0 titi-pulse" aria-hidden="true">
                <Titi mood={titiMood} size={82} />
              </div>
            </div>
            {chart && (
              <div className="relative mt-3 h-16 w-full">
                <Suspense fallback={null}>
                  <HeroChart data={data.series} />
                </Suspense>
              </div>
            )}
          </section>

          <FirstSteps hasBalance={(accounts ?? []).some((a) => a.balance > 0)} txCount={txs?.length ?? 0} goalCount={goalCount ?? 0} />

          {/* Regalo por volver tras 7 días o más (solo aparece en ese caso) */}
          <ComebackCard />

          {/* Zona 1: lo de hoy */}
          <DailyPathCard />

          {/* Un solo aviso a la vez, el más importante (ver .for-you en index.css); el orden de abajo es la prioridad */}
          <div className="for-you stagger empty:hidden space-y-5">
            {game?.streakAtRisk && (
              <Link to="/nuevo" className="rise t-bar t-bar-warn flex items-center gap-3 p-3.5 active:scale-[0.99]">
                <Glyph k="🔥" size={26} className="shrink-0 text-warn" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[15px] font-bold leading-tight">{game.shielded ? `Un escudo salvó tu racha de ${game.streak} días` : `Tu racha de ${game.streak} días corre peligro`}</span>
                  <span className="block text-xs text-ink/80">{game.shielded ? 'Ayer no anotaste y el escudo cubrió el día. Anota hoy o toca "Hoy no gasté" para seguir.' : 'Hoy aún no has anotado nada. Un gasto pequeño, o "Hoy no gasté", la mantiene viva.'}</span>
                </span>
              </Link>
            )}

            <CoolerCard />

            {reminders.find((r) => r.kind === 'sales') && (
              <Link to="/negocios" className="rise t-bar flex items-center gap-3 p-3.5 active:scale-[0.99]">
                <CalendarCheck size={22} className="shrink-0 text-brand-soft" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-tight">{reminders.filter((r) => r.kind === 'sales').length > 1 ? '¿Cuánto vendiste hoy en tus negocios?' : reminders.find((r) => r.kind === 'sales')!.title}</span>
                  <span className="block text-xs text-muted">Anota el total del día en un toque, sin producto por producto.</span>
                </span>
              </Link>
            )}

            {unread > 0 && (
              <Link to="/mas/ayuda" className="rise t-bar flex items-center gap-3 p-3.5 active:scale-[0.99]">
                <MessageCircleReply size={22} className="shrink-0 text-brand-soft" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-tight">{unread === 1 ? 'El equipo te respondió' : `El equipo te respondió ${unread} reportes`}</span>
                  <span className="block text-xs text-muted">Toca para leer la respuesta.</span>
                </span>
              </Link>
            )}

            <ApkUpdateCard />
            <MonthCloseCard txs={txs ?? []} mask={mask} />
            <BackupNudge txCount={txs?.length ?? 0} />

            {wrapped && wrapped.txCount >= 3 && new Date(clock).getDay() <= 2 && (
              <Link to="/resumen" className="rise t-sticker mx-1 flex items-center gap-3 p-3.5 active:scale-[0.99]">
                <Glyph k="🎞️" size={26} className="shrink-0 text-brand-soft" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-tight">Tu semana en 5 datos</span>
                  <span className="block text-xs text-muted">Gastaste {formatCop(wrapped.spent)}. Mira el resumen completo.</span>
                </span>
              </Link>
            )}

            {game && game.activeDays >= 3 && goalCount === 0 && feat.goals && (
              <Link to="/mas/metas" className="rise t-bar t-bar-tip flex items-center gap-3 p-3.5 active:scale-[0.99]">
                <Target size={22} className="shrink-0 text-brand-soft" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-tight">Ponle un porqué a tu ahorro</span>
                  <span className="block text-xs text-muted">Crea una meta (un celular, un viaje, un colchón) y míralo crecer.</span>
                </span>
              </Link>
            )}

            {game && <ReviewCard firstTxAt={game.firstTxAt} activeDays={game.activeDays} />}
            {game && <SurveyCard firstTxAt={game.firstTxAt} activeDays={game.activeDays} />}
            {game && <PulseCard firstTxAt={game.firstTxAt} activeDays={game.activeDays} />}
            {game && <MicroPoll activeDays={game.activeDays} firstTxAt={game.firstTxAt} hasDebts={(debts ?? []).some((d) => d.owed > 0 && (d.installment ?? 0) > 0)} pathDays={savedGame.pathDays.length} level={game.level} streak={game.streak} />}
            <WidgetPrompt />
            <InstallCard />
            <PushCard uid={session.uid} />
            <CoinPreorderCard compact />
          </div>

          <PayCycleCard coach={coach} debtPending={data.reserve.pending} />
          <MarketTodayCard />
          <IncomeGrowthCard txs={txs ?? []} mask={mask} />

          {/* Zona 2: mi mes */}
          <section className="space-y-3" aria-label={`Mi ${data.word}`}>
            <div className="rise flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="h-section">
                  <span className="h-section-ico"><CalendarCheck size={15} /></span>
                  <h2 className="h-mark font-display text-base font-bold">Mi {data.word}</h2>
                </div>
                <p className="mt-1 text-xs text-muted">{data.rangeLabel ?? 'Del 1 al último día del mes'}</p>
              </div>
              <div role="radiogroup" aria-label="Cómo contar el periodo" className="flex shrink-0 gap-1">
                {PERIOD_VIEWS.map((v) => (
                  <button key={v.id} role="radio" aria-checked={profile.view === v.id} onClick={() => setPeriodView(v.id)} className={`min-h-11 rounded-full border px-3 text-xs font-semibold transition-colors ${profile.view === v.id ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line text-muted'}`}>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rise grid grid-cols-2 gap-3" style={{ animationDelay: '120ms' }}>
              <div className="t-big t-big-income p-4">
                <p className="flex items-center gap-1 text-xs font-semibold tracking-wide text-muted">
                  <ArrowUp size={13} className="text-income" /> INGRESOS
                </p>
                <p className="tabular mt-1 font-display text-xl font-bold text-income">{mask(formatSigned(data.income, '+'))}</p>
                <p className="mt-0.5 text-xs text-muted">{data.incomeCount} {data.incomeCount === 1 ? 'entrada' : 'entradas'}</p>
              </div>
              <div className="t-big t-big-expense p-4">
                <p className="flex items-center gap-1 text-xs font-semibold tracking-wide text-muted">
                  <ArrowDown size={13} className="text-expense" /> GASTOS
                </p>
                <p className="tabular mt-1 font-display text-xl font-bold text-expense">{mask(formatSigned(data.expense, '−'))}</p>
                <p className="mt-0.5 text-xs text-muted">Se ve en Movimientos</p>
              </div>
            </div>

            {(data.income > 0 || data.expense > 0) && (
              <p className="rise text-center text-sm text-muted">
                {data.income >= data.expense ? (
                  <>
                    {data.thisPeriod} entró <b className="tabular text-income">{mask(formatCop(data.income - data.expense))}</b> más de lo que salió
                  </>
                ) : data.income >= data.expense - data.oneOffExpense ? (
                  <>
                    Sin contar tu gasto de una sola vez (<span className="tabular">{mask(formatCop(data.oneOffExpense))}</span>), entró{' '}
                    <b className="tabular text-income">{mask(formatCop(data.income - (data.expense - data.oneOffExpense)))}</b> más de lo que salió
                  </>
                ) : (
                  <>
                    {data.thisPeriod} han salido <b className="tabular text-warn">{mask(formatCop(data.expense - data.income))}</b> más de lo que ha entrado
                  </>
                )}
              </p>
            )}

            <DebtReserveCard reserve={data.reserve} free={data.money.free} word={data.word} mask={mask} />

            {data.business.count > 0 && (
              <Link to="/negocios" className="rise flex min-h-11 items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-xs text-muted active:bg-elevated">
                <Store size={16} className="shrink-0 text-brand-soft" />
                <span className="min-w-0 flex-1">
                  Negocio ({data.word === 'mes' ? 'este mes' : `esta ${data.word}`}): entró <b className="tabular text-ink">{mask(formatCop(data.business.income))}</b> · salió <b className="tabular text-ink">{mask(formatCop(data.business.expense))}</b>
                </span>
              </Link>
            )}

            <MoneySplit money={data.money} mask={mask} />

            <div className="rise grid gap-2" style={{ animationDelay: '240ms', gridTemplateColumns: `repeat(${shortcuts.length}, minmax(0, 1fr))` }}>
              {shortcuts.map(({ to, label, icon: Icon }) => (
                <Link key={label} to={to} className="shortcut-chip flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-2xl border border-line bg-elevated py-3 text-xs font-semibold transition-transform active:scale-95">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-brand/15 text-brand-soft">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  {label}
                </Link>
              ))}
            </div>
          </section>

          {/* Zona 3: actividad */}
          <section className="rise" style={{ animationDelay: '300ms' }} aria-label="Actividad">
            <div className="mb-2 flex items-center justify-between">
              <div className="h-section">
                <span className="h-section-ico"><ArrowDown size={14} /></span>
                <h2 className="h-mark font-display text-base font-bold">Últimos movimientos</h2>
              </div>
              <Link to="/movimientos" className="flex min-h-11 items-center text-xs font-semibold text-brand-soft">
                Ver todos
              </Link>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {data.recent.map((t) => {
                const out = t.type === 'expense'
                const Icon = categoryIcon(t.category, out)
                return (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                    <span className={`flex size-9 items-center justify-center rounded-full ${out ? 'bg-expense/15 text-expense' : 'bg-income/15 text-income'}`}>
                      <Icon size={17} strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.note ?? t.category}</p>
                      <p className="text-xs text-muted">
                        {[t.note ? t.category : null, relativeDay(t.date), t.account].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <p className={`tabular text-sm font-semibold ${out ? 'text-expense' : 'text-income'}`}>{mask(formatSigned(t.amount, out ? '−' : '+'))}</p>
                  </li>
                )
              })}
            </ul>
          </section>

          <BankPasteCard />

          {/* Coach y Tití en una sola tarjeta: el consejo si hay uno; si no, lo que dice Tití */}
          {coach?.enough && coach.insights[0] ? (
            <Link to="/mas/coach" className="rise t-ink flex items-start gap-3 p-3.5" style={{ animationDelay: '150ms' }}>
              <Sparkles size={20} className="mt-0.5 shrink-0 text-brand-soft" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold tracking-wider text-muted">TU COACH · {coach.level.toUpperCase()}</span>
                <span className="block font-display text-[15px] font-bold leading-tight">{coach.insights[0].title}</span>
                <span className="mt-0.5 line-clamp-2 block text-xs text-ink/80">{coach.insights[0].body}</span>
              </span>
            </Link>
          ) : (
            <div className="rise" style={{ animationDelay: '180ms' }}>
              <SpeechBubble name="rufo" mood={titiMood}>
                {says ? (
                  says
                ) : !feat.business ? (
                  <>¿Ya anotaste tus gastos de hoy? Es más fácil si lo haces al momento, con el botón rojo.</>
                ) : data.yesterdaySales > 0 ? (
                  <>
                    ¡Epa! Tus ventas de ayer dejaron <b className="tabular text-income">{formatCop(data.yesterdaySales)}</b>. Así se hace.
                  </>
                ) : (
                  <>Hoy no llevas ventas registradas. ¿Salió algún granizado o brownie? Anótalo con el botón rojo.</>
                )}
              </SpeechBubble>
            </div>
          )}

          <WorldCard />
        </>
      )}

      {pendingOpen && <RemindersSheet reminders={reminders} onClose={() => setPendingOpen(false)} />}
    </div>
  )
}
