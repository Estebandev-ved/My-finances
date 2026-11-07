import { BookOpen, CheckCircle2, Circle, Flame, Lock, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { moodFromScore, UserAvatar } from '../components/UserAvatar'
import { Helpful } from '../components/Helpful'
import { Sheet } from '../components/Sheet'
import { SkelCard } from '../components/Skeletons'
import { SubPage } from '../components/SubPage'
import { useAvatar } from '../lib/avatar'
import { useCoach } from '../lib/coach'
import { claimChallenges, completeLesson, MAX_SHIELDS, SHIELD_EVERY, useGame, useSavedGame } from '../lib/game'
import { INVITE_URL, inviteMessage, shareText } from '../lib/share'
import { LESSONS, type Lesson } from '../lib/lessons'
import { Glyph } from '../components/Glyph'

/** Niveles, racha, insignias, retos de la semana y micro-lecciones. */
export function AchievementsPage() {
  const game = useGame()
  const coach = useCoach()
  const { cfg, chosen } = useAvatar()
  const saved = useSavedGame()
  const [params, setParams] = useSearchParams()
  // La ruta diaria abre la lección directo: /mas/logros?leccion=<id>
  const [lesson, setLesson] = useState<Lesson | null>(() => LESSONS.find((l) => l.id === params.get('leccion')) ?? null)

  // Los retos terminados dan XP una sola vez: se "cobran" al verlos cumplidos
  useEffect(() => {
    if (!game) return
    claimChallenges(game.challenges.filter((c) => c.done).map((c) => `${game.weekKey}:${c.id}`))
  }, [game])

  if (!game) return <SubPage title="Logros"><SkelCard height={176} /></SubPage>
  const pct = Math.min(100, Math.round((game.xpInLevel / game.xpToNext) * 100))
  const earned = game.badges.filter((b) => b.earned).length

  return (
    <SubPage title="Logros">
      <section className="rise hero-card t-ink-line flex items-center gap-4 p-5">
        <UserAvatar config={cfg} size={84} mood={moodFromScore(coach?.score ?? 60)} level={game.level} animate />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wider text-muted">NIVEL {game.level}</p>
          <p className="font-display text-xl font-bold leading-tight">{game.levelName}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          <p className="tabular mt-1 text-[11px] text-muted">
            {game.xpInLevel} / {game.xpToNext} XP para el nivel {game.level + 1}
          </p>
        </div>
      </section>
      {!chosen && (
        <Link to="/mas/avatar" className="rise t-bar block p-3.5 text-sm font-semibold">
          Crea tu avatar para que te represente aquí →
        </Link>
      )}

      <section className="rise grid grid-cols-3 gap-3">
        <Stat icon={<Flame size={16} className="text-warn" />} label="Racha" value={`${game.streak} d`} />
        <Stat label="Mejor racha" value={`${game.bestStreak} d`} />
        <Stat label="XP total" value={String(game.xp)} />
      </section>
      <p className="rise -mt-2 text-center text-[11px] text-muted">
        Escudos: {game.shields} de {MAX_SHIELDS}. Ganas uno cada {SHIELD_EVERY} días seguidos y cubre un día sin anotar.
      </p>

      <button onClick={() => void shareText(inviteMessage(game.level, game.streak), INVITE_URL)} className="rise flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 text-sm font-semibold active:bg-elevated">
        <Share2 size={16} className="text-brand-soft" /> Invitar a un amigo
      </button>

      <section className="rise space-y-2">
        <h2 className="h-mark font-display text-base font-bold">Retos de esta semana</h2>
        {game.challenges.map((c) => (
          <div key={c.id} className={`t-bar flex items-start gap-3 p-3.5 ${c.done ? 't-bar-income' : 't-bar-idle'}`}>
            {c.done ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-income" /> : <Circle size={20} className="mt-0.5 shrink-0 text-muted" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {c.title} <span className="text-[11px] font-normal text-muted">+25 XP</span>
              </p>
              <p className="text-[11px] leading-snug text-muted">{c.hint}</p>
              {!c.done && c.target > 1 && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((c.progress / c.target) * 100)}%` }} />
                </div>
              )}
            </div>
          </div>
        ))}
      </section>

      <section className="rise">
        <h2 className="mb-2 font-display text-base font-bold">
          Insignias <span className="text-xs font-normal text-muted">{earned} de {game.badges.length}</span>
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {game.badges.map((b) => (
            <div key={b.id} title={b.hint} className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center ${b.earned ? 'border-warn/30 bg-warn/10' : 'border-line bg-surface opacity-60'}`}>
              <span className="text-2xl" aria-hidden>
                {b.earned ? <Glyph k={b.emoji} size={24} /> : <Lock size={22} className="text-muted" />}
              </span>
              <span className="text-[11px] font-semibold leading-tight">{b.title}</span>
              <span className="text-[10px] leading-tight text-muted">{b.hint}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rise space-y-2">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <BookOpen size={16} className="text-brand-soft" /> Lecciones de 2 minutos
        </h2>
        {LESSONS.map((l) => {
          const done = !!saved.lessons[l.id]
          return (
            <button key={l.id} onClick={() => setLesson(l)} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left active:bg-elevated">
              {done ? <CheckCircle2 size={20} className="shrink-0 text-income" /> : <Circle size={20} className="shrink-0 text-muted" />}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{l.title}</span>
                <span className="block text-[11px] text-muted">{l.minutes} min · +30 XP</span>
              </span>
            </button>
          )
        })}
        <p className="text-center text-[11px] text-muted">Educación financiera general, no es asesoría de inversión.</p>
      </section>

      {lesson && (
        <LessonSheet
          lesson={lesson}
          onClose={() => {
            setLesson(null)
            if (params.has('leccion')) setParams({}, { replace: true })
          }}
        />
      )}
    </SubPage>
  )
}

function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="t-big p-3 text-center">
      <p className="flex items-center justify-center gap-1 text-[11px] text-muted">
        {icon}
        {label}
      </p>
      <p className="tabular mt-1 font-display text-lg font-bold">{value}</p>
    </div>
  )
}

function LessonSheet({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const right = picked === lesson.quiz.answer

  return (
    <Sheet title={lesson.title} onClose={onClose}>
      <div className="space-y-2.5 text-sm leading-snug text-ink/90">
        {lesson.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-line bg-elevated p-3.5">
        <p className="text-sm font-semibold">{lesson.quiz.q}</p>
        <div className="mt-2 space-y-2">
          {lesson.quiz.options.map((o, i) => {
            const state = picked === null ? 'border-line bg-surface' : i === lesson.quiz.answer ? 'border-income bg-income/10' : i === picked ? 'border-expense bg-expense/10' : 'border-line bg-surface opacity-60'
            return (
              <button
                key={o}
                disabled={picked !== null}
                onClick={() => {
                  setPicked(i)
                  if (i === lesson.quiz.answer) completeLesson(lesson.id)
                }}
                className={`block w-full rounded-xl border px-3 py-2 text-left text-sm ${state}`}
              >
                {o}
              </button>
            )
          })}
        </div>
        {picked !== null && (
          <p className={`mt-3 text-xs ${right ? 'text-income' : 'text-warn'}`}>
            {right ? '¡Correcto! +30 XP. ' : 'Casi. '}
            {lesson.quiz.why}
          </p>
        )}
        <Helpful feature="lessons" />
        <button onClick={() => void shareText(`${lesson.title}: ${lesson.body[0]}`)} className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-brand-soft">
          <Share2 size={13} /> Compartir esta lección
        </button>
        {picked !== null && !right && (
          <button onClick={() => setPicked(null)} className="mt-2 text-xs font-semibold text-brand-soft">
            Intentar otra vez
          </button>
        )}
      </div>
    </Sheet>
  )
}
