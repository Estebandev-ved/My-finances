import { Check, Flame, Gift, Lock, ShieldCheck, Star, Swords } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DailyPathCard } from '../components/DailyPathCard'
import { todayIso } from '../lib/clock'
import { BOSS_NEED, bossKey, weekDays, weekDone } from '../lib/dailyPath'
import { BOSS_COINS, claimBoss, useGame, useSavedGame } from '../lib/game'

type Status = 'done' | 'today' | 'missed' | 'future'

const SEG = 92
const X_LEFT = 24
const X_RIGHT = 76
const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function Node({ status, boss, bossState }: { status: Status; boss: boolean; bossState: 'locked' | 'ready' | 'claimed' }) {
  if (boss) {
    const tone = bossState === 'claimed' ? 'bg-income text-bg' : bossState === 'ready' ? 'bg-brand text-white ring-4 ring-brand/25' : 'border-2 border-line bg-elevated text-muted'
    return (
      <span className={`flex size-16 items-center justify-center rounded-2xl ${tone}`}>
        <Swords size={30} />
      </span>
    )
  }
  if (status === 'done') {
    return (
      <span className="flex size-12 items-center justify-center rounded-full bg-income text-bg">
        <Check size={24} strokeWidth={3} />
      </span>
    )
  }
  if (status === 'today') {
    return (
      <span className="flex size-16 items-center justify-center rounded-full bg-brand text-white ring-4 ring-brand/25">
        <Flame size={30} />
      </span>
    )
  }
  if (status === 'missed') return <span className="flex size-12 items-center justify-center rounded-full border-2 border-dashed border-line text-muted" />
  return (
    <span className="flex size-12 items-center justify-center rounded-full border-2 border-line bg-elevated text-muted">
      <Lock size={20} />
    </span>
  )
}

/** Mapa: tu semana de misiones como un camino. Cada día completo enciende una parada; el domingo espera el jefe. */
export function MapPage() {
  const game = useGame()
  const saved = useSavedGame()
  const [params] = useSearchParams()
  const welcome = params.get('hoy') === '1'
  const day = todayIso()
  const days = weekDays(day)
  const done = weekDone(saved.pathDays, day)
  const key = bossKey(day)
  const claimed = saved.claimed.includes(key)
  const ready = !claimed && done >= BOSS_NEED
  const bossState = claimed ? 'claimed' : ready ? 'ready' : 'locked'
  const pct = game ? Math.min(100, Math.round((game.xpInLevel / Math.max(1, game.xpToNext)) * 100)) : 0

  const statusOf = (d: string): Status => (saved.pathDays.includes(d) ? 'done' : d === day ? 'today' : d < day ? 'missed' : 'future')

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Mapa</h1>
          <p className="text-xs text-muted">
            Semana del {fmt(days[0])} al {fmt(days[6])}
          </p>
        </div>
        {game && game.streak > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-maize/15 px-3 py-1 text-sm font-semibold text-maize">
            <Flame size={16} /> {game.streak} {game.streak === 1 ? 'día' : 'días'}
          </span>
        )}
      </header>

      <DailyPathCard />

      {welcome && (
        <Link to="/" replace className="flex min-h-11 items-center justify-center text-sm font-semibold text-muted">
          Saltar por hoy
        </Link>
      )}

      {game && (
        <section className="t-ink rise p-4" aria-label="Tu nivel">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 font-semibold">
              <Star size={16} className="text-maize" /> Nivel {game.level} · {game.levelName}
            </span>
            <span className="tabular text-xs text-muted">
              {game.xpInLevel} / {game.xpToNext} xp
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Avance al siguiente nivel">
            <div className="h-full rounded-full bg-income" style={{ width: `${pct}%` }} />
          </div>
          {game.shields > 0 && (
            <p className="mt-2 flex items-center gap-1 text-xs text-muted">
              <ShieldCheck size={14} className="text-income" /> {game.shields} {game.shields === 1 ? 'escudo' : 'escudos'} de racha guardados
            </p>
          )}
        </section>
      )}

      <section aria-label="Camino de la semana">
        <div className="relative">
          {days.map((d, i) => {
            const boss = i === 6
            const x = i % 2 === 0 ? X_LEFT : X_RIGHT
            const nx = (i + 1) % 2 === 0 ? X_LEFT : X_RIGHT
            const st = statusOf(d)
            return (
              <div key={d} className="relative" style={{ height: boss ? 80 : SEG }}>
                {!boss && (
                  <svg className="absolute left-0 top-6 w-full overflow-visible" height={SEG} viewBox={`0 0 100 ${SEG}`} preserveAspectRatio="none" aria-hidden="true">
                    <path d={`M ${x} 0 C ${x} ${SEG / 2}, ${nx} ${SEG / 2}, ${nx} ${SEG}`} fill="none" stroke={st === 'done' ? 'var(--color-income)' : 'var(--color-line)'} strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                )}
                <div className="absolute top-0 -translate-x-1/2" style={{ left: `${x}%` }}>
                  <Node status={st} boss={boss} bossState={bossState} />
                </div>
                <div className="absolute top-1 max-w-[46%]" style={x === X_LEFT ? { left: '46%' } : { right: '46%', textAlign: 'right' }}>
                  <p className={`text-sm font-semibold leading-tight ${st === 'future' && !boss ? 'text-muted' : ''}`}>{boss ? 'Jefe del domingo' : DAY_NAMES[i]}</p>
                  <p className="mt-0.5 text-xs text-muted">{boss ? (claimed ? '¡Derrotado!' : `${done} de ${BOSS_NEED} días`) : st === 'done' ? 'Misiones listas' : st === 'today' ? 'Hoy' : st === 'missed' ? 'Sin completar' : fmt(d)}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="t-ink rise p-4" aria-label="Jefe de la semana">
        <p className="flex items-center gap-2 font-display font-bold">
          <Swords size={18} className="text-maize" /> Jefe: semana constante
        </p>
        <p className="mt-1 text-sm text-muted">Completa las 3 misiones en {BOSS_NEED} de los 7 días de la semana y lo derrotas.</p>
        <div className="mt-3 flex gap-1.5" aria-hidden="true">
          {days.map((d) => (
            <span key={d} className={`h-2 flex-1 rounded-full ${saved.pathDays.includes(d) ? 'bg-income' : 'bg-elevated'}`} />
          ))}
        </div>
        {ready && (
          <button type="button" onClick={() => claimBoss(key)} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-white active:scale-[0.98]">
            <Gift size={18} /> Reclamar +{BOSS_COINS} monedas
          </button>
        )}
        {claimed && <p className="mt-3 text-sm font-semibold text-income">Premio reclamado. La próxima semana, otro jefe.</p>}
      </section>
    </div>
  )
}
