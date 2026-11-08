import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Snowflake, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SpeechBubble } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { COOL_OPTIONS, FEELINGS, coolProgress, coolerStats, feelingLabel, lifeHours, lifeLabel, remainingLabel, resistStreak, wishPhase } from '../lib/cooler'
import { addWish, dropWish, keepWish, removeWish } from '../lib/coolerDb'
import { db, type Wish } from '../lib/db'
import { formatCop } from '../lib/format'
import { claimResist, RESIST_COINS } from '../lib/game'
import { useIncome, type IncomeProfile } from '../lib/income'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'

/** Hora actual que se refresca cada minuto, para que las cuentas regresivas avancen solas. */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])
  return now
}

export function CoolerPage() {
  const wishes = useLiveQuery(() => db.wishes.orderBy('due').toArray())
  const income = useIncome()
  const now = useNow()
  const [params] = useSearchParams()
  const [adding, setAdding] = useState(params.get('nuevo') === '1')
  const [deciding, setDeciding] = useState<Wish | null>(null)

  const list = wishes ?? []
  const stats = coolerStats(list, now)
  const open = list.filter((w) => w.status === 'waiting')
  const closed = list.filter((w) => w.status !== 'waiting').sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0))
  const streak = resistStreak(
    list.filter((w) => w.status === 'dropped' && w.resolvedAt).map((w) => w.resolvedAt as number),
    now,
  )

  return (
    <SubPage
      title="Enfriador"
      right={
        <button onClick={() => setAdding(true)} className="flex min-h-11 items-center gap-1 rounded-full bg-brand px-4 text-xs font-bold text-white active:scale-95">
          <Plus size={14} /> Antojo
        </button>
      }
    >
      <SpeechBubble name="rufo" mood={stats.ready ? 'thinking' : streak >= 3 ? 'celebrate' : streak >= 1 ? 'happy' : 'neutral'}>
        {stats.ready
          ? 'Ya pasó el tiempo de uno de tus antojos. Con la cabeza fría, ¿todavía lo quieres?'
          : streak >= 3
            ? `¡${streak} días seguidos dejando pasar antojos! Tu cabeza fría está ganando.`
            : streak >= 1
              ? 'Dejaste pasar un antojo. Eso también es ahorrar. Sigue así, a tu ritmo.'
              : 'Si algo te dan ganas de comprar ya, anótalo aquí. Lo dejamos enfriar un par de días y después decides con calma. Sin culpa.'}
      </SpeechBubble>

      {stats.dropped > 0 && (
        <section className="t-ink grid grid-cols-3 gap-2 p-4 text-center" aria-label="Tu resistencia">
          <div>
            <p className="tabular font-display text-xl font-bold text-income">{formatCop(stats.saved)}</p>
            <p className="text-[11px] text-muted">que no salieron</p>
          </div>
          <div>
            <p className="tabular font-display text-xl font-bold">{stats.dropped}</p>
            <p className="text-[11px] text-muted">{stats.dropped === 1 ? 'antojo dejado pasar' : 'antojos dejados pasar'}</p>
          </div>
          <div>
            <p className="tabular font-display text-xl font-bold">{streak}</p>
            <p className="text-[11px] text-muted">{streak === 1 ? 'día de racha' : 'días de racha'}</p>
          </div>
        </section>
      )}

      {open.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line p-6 text-center">
          <Snowflake size={28} className="mx-auto text-brand-soft" />
          <p className="mt-2 text-sm font-semibold">No tienes antojos esperando</p>
          <p className="mt-1 text-xs text-muted">Cuando te dé ganas de comprar algo sin planearlo, anótalo antes de pagar.</p>
        </div>
      )}

      <ul className="space-y-3">
        {open.map((w) => (
          <WishCard key={w.id} wish={w} now={now} income={income} onDecide={() => setDeciding(w)} />
        ))}
      </ul>

      {closed.length > 0 && (
        <section>
          <h2 className="h-mark font-display text-base font-bold">Ya decididos</h2>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface">
            {closed.slice(0, 12).map((w) => (
              <li key={w.id} className="flex items-center gap-2 px-3.5 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate">
                  {w.name}
                  <span className="ml-1.5 text-xs text-muted">{w.status === 'dropped' ? 'lo dejaste pasar' : 'lo sigues queriendo'}</span>
                </span>
                <span className={`tabular text-xs font-semibold ${w.status === 'dropped' ? 'text-income' : 'text-muted'}`}>{formatCop(w.price)}</span>
                <button onClick={() => void removeWish(w.id)} aria-label={`Quitar ${w.name} de la lista`} className="flex size-9 items-center justify-center text-muted">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {adding && <AddSheet income={income} initialName={(params.get('nombre') ?? '').slice(0, 60)} initialPrice={(params.get('precio') ?? '').replace(/\D/g, '').slice(0, 14)} onClose={() => setAdding(false)} />}
      {deciding && <DecideSheet wish={deciding} onClose={() => setDeciding(null)} />}
    </SubPage>
  )
}

function WishCard({ wish, now, income, onDecide }: { wish: Wish; now: number; income: IncomeProfile; onDecide: () => void }) {
  const phase = wishPhase(wish, now)
  const hours = lifeHours(wish.price, income)
  const feeling = feelingLabel(wish.feeling)
  return (
    <li className="rise t-ink p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-bold leading-tight">{wish.name}</h3>
          <p className="tabular mt-0.5 text-sm text-muted">
            {formatCop(wish.price)}
            {feeling && <span className="ml-2 text-xs">· te sentías {feeling.toLowerCase()}</span>}
          </p>
        </div>
      </div>
      {hours !== null && <p className="mt-2 rounded-xl bg-elevated p-2.5 text-xs">Eso equivale a <b>{lifeLabel(hours)}</b>.</p>}

      {phase === 'cooling' ? (
        <>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={Math.round(coolProgress(wish, now) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Enfriamiento">
            <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${Math.max(4, coolProgress(wish, now) * 100)}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted">Enfriándose: {remainingLabel(wish, now)}. Aún no se puede decidir.</p>
        </>
      ) : (
        <button onClick={onDecide} className="mt-3 w-full rounded-2xl bg-brand py-3 font-display text-sm font-bold text-white active:scale-[0.98]">
          Ya pasó el tiempo: decidir
        </button>
      )}
    </li>
  )
}

function AddSheet({ income, initialName = '', initialPrice = '', onClose }: { income: IncomeProfile; initialName?: string; initialPrice?: string; onClose: () => void }) {
  const [name, setName] = useState(initialName)
  const [price, setPrice] = useState(initialPrice)
  const [hours, setHours] = useState<48 | 72>(72)
  const [feeling, setFeeling] = useState('')
  const n = Number(price.replace(/\D/g, '') || 0)
  const life = n > 0 ? lifeHours(n, income) : null
  const valid = name.trim().length > 0 && n > 0

  return (
    <Sheet title="Me dio un antojo" onClose={onClose}>
      <label className="block text-xs text-muted" htmlFor="wn">
        ¿Qué quieres comprar?
      </label>
      <input id="wn" value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} placeholder="Zapatillas, audífonos, salida…" className={input} />
      <label className="mt-3 block text-xs text-muted" htmlFor="wp">
        ¿Cuánto cuesta? (COP)
      </label>
      <input id="wp" value={n ? formatCop(n) : ''} onChange={(e) => setPrice(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />

      {n > 0 &&
        (life !== null ? (
          <p className="mt-2 rounded-xl bg-warn/10 p-3 text-sm">
            Eso son <b>{lifeLabel(life)}</b>. ¿Vale la pena ese tiempo?
          </p>
        ) : (
          <p className="mt-2 text-xs text-muted">
            Si cuentas cuánto te entra en <Link to="/mas/ingresos" className="font-semibold text-brand-soft">Mi ingreso</Link>, te digo cuántas horas de tu tiempo cuesta.
          </p>
        ))}

      <p className="mt-4 text-xs text-muted">¿Cómo te sientes ahora? (opcional)</p>
      <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label="Cómo te sientes">
        {FEELINGS.map((f) => (
          <button key={f.id} type="button" aria-pressed={feeling === f.id} onClick={() => setFeeling(feeling === f.id ? '' : f.id)} className={`min-h-11 rounded-full border px-3.5 text-sm ${feeling === f.id ? 'border-brand bg-brand/15 font-semibold' : 'border-line bg-elevated'}`}>
            <span aria-hidden="true">{f.emoji}</span> {f.label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-xs text-muted">¿Cuánto lo dejamos enfriar?</p>
      <div className="mt-1 grid grid-cols-2 gap-2" role="group" aria-label="Tiempo de enfriamiento">
        {COOL_OPTIONS.map((o) => (
          <button key={o.hours} type="button" aria-pressed={hours === o.hours} onClick={() => setHours(o.hours)} className={`rounded-2xl border p-3 text-left ${hours === o.hours ? 'border-brand bg-brand/15' : 'border-line bg-elevated'}`}>
            <span className="block font-display text-sm font-bold">{o.label}</span>
            <span className="block text-[11px] text-muted">{o.hint}</span>
          </button>
        ))}
      </div>

      <button
        onClick={async () => {
          await addWish(name, n, hours, feeling || undefined)
          onClose()
        }}
        disabled={!valid}
        className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted"
      >
        Congelar antojo
      </button>
      <p className="mt-2 text-center text-[11px] text-muted">No es un gasto: solo lo guardamos para que lo pienses.</p>
    </Sheet>
  )
}

function DecideSheet({ wish, onClose }: { wish: Wish; onClose: () => void }) {
  const goals = useLiveQuery(() => db.goals.toArray())
  const open = (goals ?? []).filter((g) => g.saved < g.target && !g.purchasedAt)
  const [goalId, setGoalId] = useState<number | null>(null)
  const chosen = goalId ?? open[0]?.id

  return (
    <Sheet title={wish.name} onClose={onClose}>
      <p className="text-sm">
        Pasaron {wish.hours} horas. Con la cabeza fría, <b>¿todavía quieres esto por {formatCop(wish.price)}</b> o prefieres ese dinero para algo tuyo?
      </p>

      {open.length > 0 && (
        <>
          <p className="mt-4 text-xs text-muted">Si lo dejas pasar, aparto el valor en:</p>
          <div className="mt-1 space-y-2" role="radiogroup" aria-label="Meta donde apartar">
            {open.map((g) => (
              <button key={g.id} role="radio" aria-checked={chosen === g.id} onClick={() => setGoalId(g.id)} className={`flex min-h-11 w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-sm ${chosen === g.id ? 'border-brand bg-brand/15 font-semibold' : 'border-line bg-elevated'}`}>
                <span className="truncate">{g.name}</span>
                <span className="tabular text-xs text-muted">{formatCop(g.saved)} / {formatCop(g.target)}</span>
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-muted">Apartar es una reserva en la app: la plata sigue en tu cuenta de siempre.</p>
        </>
      )}

      <button
        onClick={async () => {
          if (await dropWish(wish.id, chosen)) claimResist(wish.id)
          onClose()
        }}
        className="mt-5 w-full rounded-2xl bg-income py-3 font-display font-bold text-bg active:scale-[0.98]"
      >
        {chosen !== undefined ? 'Lo dejo pasar y aparto el valor' : 'Lo dejo pasar'}
      </button>
      <button
        onClick={async () => {
          await keepWish(wish.id)
          onClose()
        }}
        className="mt-2 w-full rounded-2xl bg-elevated py-3 text-sm font-semibold active:scale-[0.98]"
      >
        Sí lo quiero (lo anoto yo cuando lo compre)
      </button>
      <p className="mt-2 text-center text-[11px] text-muted">Cualquiera de las dos está bien: lo importante es que lo decidiste tú, sin afán. Si lo dejas pasar ganas 25 XP y {RESIST_COINS} monedas de Tití.</p>
    </Sheet>
  )
}
