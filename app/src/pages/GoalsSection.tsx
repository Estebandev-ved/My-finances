import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatedList } from '../components/AnimatedList'
import { Check, ExternalLink, Link2, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Character } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { db, type Goal } from '../lib/db'
import { formatCop } from '../lib/format'
import { TOPICS, isGoalDone, normalizeLink, topicLabel, topicOf, topicTip, type GoalTopic } from '../lib/goalsAssistant'
import { nowMs, todayIso } from '../lib/clock'

const DAY = 86_400_000
const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'

/* ───────────── Metas ───────────── */

export function Goals() {
  const goals = useLiveQuery(() => db.goals.toArray())
  const [creating, setCreating] = useState(false)
  const [depositing, setDepositing] = useState<Goal | null>(null)

  const progress = useMemo(() => {
    if (!goals?.length) return 0
    const target = goals.reduce((s, g) => s + g.target, 0)
    return target ? Math.min(1, goals.reduce((s, g) => s + g.saved, 0) / target) : 0
  }, [goals])

  return (
    <div className="space-y-4">
      <section className="flex flex-col items-center">
        <div className="w-44 transition-transform duration-700 ease-out" style={{ transform: `scale(${0.82 + 0.28 * progress})` }}>
          <Character name="cerdito-meta" className="w-full rounded-3xl" />
        </div>
        <p className="mt-3 text-sm text-muted">{goals?.length ? `Cerdito Meta va al ${Math.round(progress * 100)}% de tus metas` : 'Crea tu primera meta y Cerdito Meta se irá llenando'}</p>
      </section>

      <div className="flex items-center justify-between">
        <h2 className="h-mark font-display text-base font-bold">Mis metas</h2>
        <button onClick={() => setCreating(true)} className="flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white active:scale-95">
          <Plus size={14} /> Nueva meta
        </button>
      </div>

      <AnimatedList as="div" className="space-y-4">
      {goals?.map((g) => {
        const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0
        const done = isGoalDone(g)
        const left = g.target - g.saved
        const months = g.deadline ? Math.max(1, Math.ceil((g.deadline - nowMs()) / (30 * DAY))) : 0
        return (
          <div key={g.id} className="rounded-2xl border border-line bg-surface">
            <button onClick={() => setDepositing(g)} className="block w-full rounded-2xl p-4 text-left active:bg-elevated">
              <div className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 truncate font-semibold">{g.name}</span>
                <span className={`tabular shrink-0 text-sm font-bold ${done ? 'text-income' : 'text-brand-soft'}`}>{done ? (g.purchasedAt ? 'Comprada' : '¡Cumplida!') : `${Math.round(pct)}%`}</span>
              </div>
              {g.topic && <span className="mt-1 inline-block rounded-full bg-elevated px-2 py-0.5 text-[10px] text-muted">{topicLabel(topicOf(g))}</span>}
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                <div className={`h-full rounded-full ${done ? 'bg-income' : 'bg-brand'} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
              </div>
              <p className="tabular mt-2 text-xs text-muted">
                {formatCop(g.saved)} de {formatCop(g.target)}
                {g.deadline && !done && ` · meta: ${dateFmt.format(g.deadline)}`}
              </p>
              {g.deadline && !done && <p className="tabular mt-0.5 text-xs text-income">Ahorrando {formatCop(left / months)} al mes llegas a tiempo.</p>}
            </button>
            {done && g.link && !g.purchasedAt && <PurchaseActions goal={g} />}
          </div>
        )
      })}
      </AnimatedList>

      {creating && <NewGoalSheet onClose={() => setCreating(false)} />}
      {depositing && <DepositSheet goal={depositing} onClose={() => setDepositing(null)} />}
    </div>
  )
}

/** Meta cumplida con enlace de compra: llevar a comprar o marcar que ya se compró. */
function PurchaseActions({ goal }: { goal: Goal }) {
  return (
    <div className="border-t border-line p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-income">
        <Sparkles size={14} /> ¡Lo lograste! Ya tienes la plata para comprarlo.
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <a href={goal.link} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl bg-brand py-2.5 text-sm font-bold text-white active:scale-[0.98]">
          <ExternalLink size={14} /> Ir a comprar
        </a>
        <button onClick={() => void db.goals.update(goal.id, { purchasedAt: Date.now() })} className="flex items-center justify-center gap-1.5 rounded-xl bg-elevated py-2.5 text-sm font-semibold active:scale-[0.98]">
          <Check size={14} /> Ya la compré
        </button>
      </div>
    </div>
  )
}

/** Tema y enlace de compra: lo que le da contexto al asistente. */
function GoalDetails({ topic, setTopic, link, setLink }: { topic: GoalTopic | ''; setTopic: (t: GoalTopic | '') => void; link: string; setLink: (v: string) => void }) {
  const linkOk = !link.trim() || normalizeLink(link) !== null
  return (
    <>
      <p className="mt-3 text-xs text-muted">¿De qué trata? Así te acompaño mejor.</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Tema de la meta">
        {TOPICS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTopic(topic === t.id ? '' : t.id)} aria-pressed={topic === t.id} className={`rounded-full border px-3 py-1 text-xs font-medium ${topic === t.id ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line text-muted'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {topic && <p className="mt-2 rounded-xl bg-elevated p-3 text-[11px] leading-snug text-muted">{topicTip(topic)}</p>}
      <label className="mt-3 flex items-center gap-1.5 text-xs text-muted" htmlFor="glink">
        <Link2 size={12} /> Link de la compra (opcional)
      </label>
      <input id="glink" value={link} onChange={(e) => setLink(e.target.value.slice(0, 500))} inputMode="url" autoCapitalize="none" placeholder="Pega aquí el link del producto" className={input} />
      {linkOk ? <p className="mt-1 text-[11px] text-muted">Cuando cumplas la meta te lo recuerdo y te llevo directo.</p> : <p className="mt-1 text-[11px] text-expense">Ese link no parece válido. Pega la dirección completa de la página.</p>}
    </>
  )
}

function NewGoalSheet({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [deadline, setDeadline] = useState('')
  const [topic, setTopic] = useState<GoalTopic | ''>('')
  const [link, setLink] = useState('')
  const targetN = Number(target.replace(/\D/g, '') || 0)
  const linkOk = !link.trim() || normalizeLink(link) !== null
  const valid = name.trim() !== '' && targetN > 0 && linkOk

  const save = async () => {
    if (!valid) return
    await db.goals.add({
      name: name.trim(),
      target: targetN,
      saved: 0,
      deadline: deadline ? new Date(`${deadline}T12:00:00`).getTime() : undefined,
      createdAt: Date.now(),
      topic: topic || undefined,
      link: normalizeLink(link) ?? undefined,
    })
    onClose()
  }

  return (
    <Sheet title="Nueva meta" onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="gn">
        ¿Qué quieres lograr?
      </label>
      <input id="gn" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ej. Portátil nuevo" className={input} />
      <label className="mt-3 block text-xs text-muted" htmlFor="gt">
        ¿Cuánto necesitas? (COP)
      </label>
      <input id="gt" value={targetN ? formatCop(targetN) : ''} onChange={(e) => setTarget(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
      <label className="mt-3 block text-xs text-muted" htmlFor="gd">
        ¿Para cuándo? (opcional)
      </label>
      <input id="gd" type="date" value={deadline} min={todayIso()} onChange={(e) => setDeadline(e.target.value)} className={input} />
      <GoalDetails topic={topic} setTopic={setTopic} link={link} setLink={setLink} />
      <button onClick={() => void save()} disabled={!valid} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Crear meta
      </button>
    </Sheet>
  )
}

function DepositSheet({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const [amount, setAmount] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [topic, setTopic] = useState<GoalTopic | ''>(goal.topic ? topicOf(goal) : '')
  const [link, setLink] = useState(goal.link ?? '')
  const n = Number(amount.replace(/\D/g, '') || 0)
  // Se lee la meta fresca al guardar: otra pantalla (p. ej. el reparto de un ingreso) pudo cambiar lo apartado
  const move = async (sign: 1 | -1) => {
    await db.transaction('rw', db.goals, async () => {
      const g = await db.goals.get(goal.id)
      if (g) await db.goals.update(g.id, { saved: Math.max(0, g.saved + sign * n) })
    })
    onClose()
  }
  const linkOk = !link.trim() || normalizeLink(link) !== null
  const changed = (topic || undefined) !== goal.topic || (normalizeLink(link) ?? undefined) !== goal.link

  return (
    <Sheet title={goal.name} onClose={onClose}>
      <p className="tabular text-sm text-muted">
        Llevas {formatCop(goal.saved)} de {formatCop(goal.target)}
      </p>
      <label className="mt-4 block text-xs text-muted" htmlFor="dep">
        ¿Cuánto apartas hoy para esta meta?
      </label>
      <input id="dep" value={n ? formatCop(n) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
      <p className="mt-1 text-[11px] text-muted">Apartar es una reserva en la app: la plata sigue en tu cuenta de siempre.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          onClick={() => void move(-1)}
          disabled={n <= 0}
          className="rounded-2xl bg-elevated py-3 text-sm font-semibold disabled:opacity-40"
        >
          Sacar
        </button>
        <button
          onClick={() => void move(1)}
          disabled={n <= 0}
          className="rounded-2xl bg-income py-3 font-display text-sm font-bold text-bg disabled:bg-elevated disabled:text-muted"
        >
          Apartar
        </button>
      </div>

      <div className="mt-4 border-t border-line pt-1">
        <GoalDetails topic={topic} setTopic={setTopic} link={link} setLink={setLink} />
        {changed && (
          <button
            onClick={async () => {
              if (!linkOk) return
              await db.goals.update(goal.id, { topic: topic || undefined, link: normalizeLink(link) ?? undefined, purchasedAt: normalizeLink(link) === goal.link ? goal.purchasedAt : undefined })
              onClose()
            }}
            disabled={!linkOk}
            className="mt-3 w-full rounded-2xl bg-brand py-2.5 text-sm font-bold text-white disabled:bg-elevated disabled:text-muted"
          >
            Guardar cambios
          </button>
        )}
      </div>

      {confirmDelete ? (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
          <span className="flex-1">¿Borrar esta meta?</span>
          <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
            No
          </button>
          <button
            onClick={async () => {
              await db.goals.delete(goal.id)
              onClose()
            }}
            className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
          >
            Borrar
          </button>
        </div>
      ) : (
        <button onClick={() => setConfirmDelete(true)} className="mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
          <Trash2 size={13} /> Borrar meta
        </button>
      )}
    </Sheet>
  )
}
