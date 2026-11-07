import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, PiggyBank, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { SpeechBubble } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { useBusinesses } from '../lib/business'
import { useCategories } from '../lib/categories'
import { db, type Pocket } from '../lib/db'
import { useFeatures } from '../lib/features'
import { formatCop } from '../lib/format'
import { summarizeMoney } from '../lib/money'
import { POCKET_COLORS, addPocket, deletePocket, monthlyLimit, movePocketMoney, summarize, updatePocket, usePockets, type PocketStat } from '../lib/pockets'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'
const SUGGESTIONS = ['Comida', 'Transporte', 'Estudio', 'Ocio', 'Ropa', 'Salud', 'Servicios', 'Regalos']

type Editing = { kind: 'spend' | 'save'; pocket?: Pocket } | null

export function BudgetPage() {
  const pockets = usePockets()
  const txs = useLiveQuery(() => db.transactions.toArray())
  const recurring = useLiveQuery(() => db.recurring.toArray())
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const [editing, setEditing] = useState<Editing>(null)
  const [moving, setMoving] = useState<Pocket | null>(null)
  const [chooser, setChooser] = useState(false)

  const data = useMemo(() => (pockets && txs && recurring ? summarize(pockets, txs, recurring) : null), [pockets, txs, recurring])
  const accountName = useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a.name])), [accounts])
  const withoutAccount = (pockets ?? []).filter((p) => p.kind === 'save' && (p.accountId === undefined || !accountName.has(p.accountId)))
  const worst = data?.spend.filter((s) => (s.pocket.limit ?? 0) > 0 && s.pct >= 80).sort((a, z) => z.pct - a.pct)[0]

  return (
    <SubPage
      title="Presupuesto"
      right={
        <button onClick={() => setChooser(true)} className="flex items-center gap-1 rounded-full bg-brand px-3 py-2 text-xs font-bold text-white active:scale-95">
          <Plus size={14} /> Bolsillo
        </button>
      }
    >
      {!data ? (
        <div className="skeleton h-48" />
      ) : (
        <>
          <Summary data={data} />

          {worst && (
            <SpeechBubble name="rufo">
              {worst.pct >= 100 ? (
                <>
                  Te pasaste en <b>{worst.pocket.name}</b> por <b className="tabular text-expense">{formatCop(-worst.left)}</b>.
                </>
              ) : (
                <>
                  Ojo con <b>{worst.pocket.name}</b>: ya gastaste el <b className="text-warn">{Math.round(worst.pct)}%</b> y te quedan <b className="tabular">{formatCop(worst.left)}</b>.
                </>
              )}
            </SpeechBubble>
          )}

          <section className="space-y-2" aria-label="Bolsillos para gastar">
            <h2 className="h-mark font-display text-base font-bold">Para gastar</h2>
            {data.spend.length === 0 ? (
              <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Crea un bolsillo con un tope mensual (por ejemplo "Comida") y agrúpale las categorías que cubre.</p>
            ) : (
              data.spend.map((s) => <SpendCard key={s.pocket.id} stat={s} onOpen={() => setEditing({ kind: 'spend', pocket: s.pocket })} />)
            )}
            {data.loose.length > 0 && (
              <div className="rounded-2xl border border-warn/40 bg-warn/10 p-3">
                <p className="text-xs font-semibold">Gastos sin bolsillo este mes</p>
                <ul className="mt-1.5 flex flex-wrap gap-2">
                  {data.loose.map((l) => (
                    <li key={l.category}>
                      <button onClick={() => setEditing({ kind: 'spend', pocket: { id: 0, name: l.category, kind: 'spend', categories: [l.category], limit: Math.ceil(l.spent / 10_000) * 10_000, createdAt: 0 } })} className="rounded-full border border-line bg-surface px-3 py-1 text-xs">
                        {l.category} <span className="tabular text-muted">{formatCop(l.spent)}</span> <span className="text-brand-soft">+ bolsillo</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="space-y-2" aria-label="Bolsillos para ahorrar">
            <h2 className="h-mark font-display text-base font-bold">Para ahorrar</h2>
            {withoutAccount.length > 0 && (
              <button onClick={() => setEditing({ kind: 'save', pocket: withoutAccount[0] })} className="flex w-full items-start gap-2 rounded-2xl border border-warn/40 bg-warn/10 p-3 text-left text-xs text-warn">
                <AlertTriangle size={15} className="mt-px shrink-0" />
                <span>
                  {withoutAccount.length === 1 ? 'Un bolsillo no dice' : `${withoutAccount.length} bolsillos no dicen`} en qué cuenta está su plata. Toca para asignarla y que tu "libre para gastar" sea exacto.
                </span>
              </button>
            )}
            {data.save.length === 0 ? (
              <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Aparta plata para algo específico (un viaje, imprevistos) sin mezclarla con lo demás.</p>
            ) : (
              data.save.map((p) => <SaveCard key={p.id} pocket={p} accountName={p.accountId === undefined ? undefined : accountName.get(p.accountId)} onOpen={() => setMoving(p)} onEdit={() => setEditing({ kind: 'save', pocket: p })} />)
            )}
          </section>

          <Split pockets={data.spend} />
        </>
      )}

      {chooser && (
        <Sheet title="Nuevo bolsillo" onClose={() => setChooser(false)}>
          <div className="grid gap-2">
            <button
              onClick={() => (setChooser(false), setEditing({ kind: 'spend' }))}
              className="flex items-center gap-3 rounded-2xl border border-line bg-elevated p-4 text-left active:bg-line"
            >
              <ShoppingBag size={22} className="text-brand-soft" />
              <span>
                <span className="block font-semibold">Para gastar</span>
                <span className="block text-xs text-muted">Un tope al mes para ciertas categorías (comida, transporte…)</span>
              </span>
            </button>
            <button
              onClick={() => (setChooser(false), setEditing({ kind: 'save' }))}
              className="flex items-center gap-3 rounded-2xl border border-line bg-elevated p-4 text-left active:bg-line"
            >
              <PiggyBank size={22} className="text-income" />
              <span>
                <span className="block font-semibold">Para ahorrar</span>
                <span className="block text-xs text-muted">Plata apartada con nombre y, si quieres, una meta</span>
              </span>
            </button>
          </div>
        </Sheet>
      )}
      {editing && <PocketSheet kind={editing.kind} pocket={editing.pocket} others={pockets ?? []} onClose={() => setEditing(null)} />}
      {moving && <MoneySheet pocket={moving} onClose={() => setMoving(null)} />}
    </SubPage>
  )
}

function Summary({ data }: { data: ReturnType<typeof summarize> }) {
  const over = data.toAssign < 0
  return (
    <section className="hero-card rise rounded-3xl border border-brand/25 p-5">
      <p className="text-xs font-medium tracking-wider text-muted">ESTE MES</p>
      <div className="mt-2 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[11px] text-muted">{data.expected > data.received ? 'Esperas recibir' : 'Has recibido'}</p>
          <p className="tabular font-display text-xl font-bold">{formatCop(data.expected)}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted">Has gastado</p>
          <p className="tabular font-display text-xl font-bold text-expense">{formatCop(data.spent)}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted">En bolsillos de gasto</p>
          <p className="tabular text-base font-semibold">{formatCop(data.planned)}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted">{over ? 'Te pasaste de lo que recibes' : 'Por asignar'}</p>
          <p className={`tabular text-base font-semibold ${over ? 'text-expense' : 'text-income'}`}>{formatCop(Math.abs(data.toAssign))}</p>
        </div>
      </div>
      {data.expected === 0 && <p className="mt-3 text-[11px] text-muted">Cuando registres un ingreso (o crees uno recurrente como tu mesada) aquí verás cuánto te falta por repartir.</p>}
    </section>
  )
}

function SpendCard({ stat, onOpen }: { stat: PocketStat; onOpen: () => void }) {
  const { pocket, spent, left, pct } = stat
  const color = pct >= 100 ? 'bg-expense' : pct >= 80 ? 'bg-warn' : 'bg-income'
  return (
    <button onClick={onOpen} className="block w-full rounded-2xl border border-line bg-surface p-4 text-left active:bg-elevated">
      <div className="flex items-center gap-2">
        <span className="size-3 shrink-0 rounded-full" style={{ background: pocket.color ?? POCKET_COLORS[0] }} />
        <span className="flex-1 truncate font-semibold">{pocket.name}</span>
        <span className="tabular text-xs text-muted">
          {formatCop(spent)} / {formatCop(pocket.limit ?? 0)}
          {pocket.period === 'half' && ' · quincena'}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-label={`Gastado de ${pocket.name}`} aria-valuenow={Math.min(100, Math.round(pct))} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${color} transition-[width] duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className={`tabular mt-1.5 text-xs ${left < 0 ? 'text-expense' : 'text-muted'}`}>{left < 0 ? `Te pasaste por ${formatCop(-left)}` : `Te quedan ${formatCop(left)}`}</p>
      {(pocket.categories?.length ?? 0) > 0 && <p className="mt-1 truncate text-[11px] text-muted">{pocket.categories!.join(' · ')}</p>}
    </button>
  )
}

function SaveCard({ pocket, accountName, onOpen, onEdit }: { pocket: Pocket; accountName?: string; onOpen: () => void; onEdit: () => void }) {
  const saved = pocket.saved ?? 0
  const pct = pocket.target ? Math.min(100, (saved / pocket.target) * 100) : 0
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center gap-2">
        <span className="size-3 shrink-0 rounded-full" style={{ background: pocket.color ?? POCKET_COLORS[3] }} />
        <button onClick={onEdit} className="flex-1 truncate text-left font-semibold">
          {pocket.name}
        </button>
        <span className="tabular font-display text-lg font-bold text-income">{formatCop(saved)}</span>
      </div>
      <p className={`mt-1 text-[11px] ${accountName ? 'text-muted' : 'text-warn'}`}>{accountName ? `En ${accountName}` : 'Sin cuenta asignada'}</p>
      {pocket.target ? (
        <>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-label={`Avance de ${pocket.name}`} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-income transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="tabular mt-1.5 text-xs text-muted">{saved >= pocket.target ? '¡Meta cumplida!' : `${Math.round(pct)}% de ${formatCop(pocket.target)}`}</p>
        </>
      ) : (
        <p className="mt-1 text-xs text-muted">Sin meta</p>
      )}
      <button onClick={onOpen} className="mt-3 w-full rounded-xl bg-elevated py-2 text-sm font-semibold active:scale-[0.98]">
        Apartar o sacar
      </button>
    </div>
  )
}

/** Crear o editar un bolsillo. */
function PocketSheet({ kind, pocket, others, onClose }: { kind: 'spend' | 'save'; pocket?: Pocket; others: Pocket[]; onClose: () => void }) {
  const expenseCats = useCategories('expense')
  const businesses = useBusinesses() ?? []
  const feat = useFeatures().on
  const isNew = !pocket || pocket.id === 0
  const [name, setName] = useState(pocket?.name ?? '')
  const [amount, setAmount] = useState(String((kind === 'spend' ? pocket?.limit : pocket?.target) ?? ''))
  const [cats, setCats] = useState<string[]>(pocket?.categories ?? [])
  const [initial, setInitial] = useState('')
  const [period, setPeriod] = useState<'month' | 'half'>(pocket?.period ?? 'month')
  const [color, setColor] = useState(pocket?.color ?? POCKET_COLORS[kind === 'spend' ? 0 : 3])
  const accounts = useLiveQuery(() => db.accounts.toArray()) ?? []
  // undefined = todavía no eligió; 'none' = eligió "aún no lo sé"
  const [accountId, setAccountId] = useState<number | 'none' | undefined>(pocket?.accountId)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const n = Number(amount.replace(/\D/g, '') || 0)
  const initialN = Number(initial.replace(/\D/g, '') || 0)

  const allCats = [...new Set([...expenseCats, ...(feat.business ? businesses.map((b) => b.costCat) : []), ...cats])]
  const takenBy = (c: string) => others.find((o) => o.id !== pocket?.id && o.kind === 'spend' && (o.categories ?? []).includes(c))
  const valid = name.trim() !== '' && (kind === 'save' ? accountId !== undefined : n > 0)

  const suggest = (s: string) => {
    setName(s)
    const match = expenseCats.find((c) => c.toLowerCase() === s.toLowerCase())
    if (match && !takenBy(match)) setCats([match])
  }

  const save = async () => {
    if (!valid) return
    if (others.some((o) => o.id !== pocket?.id && o.kind === kind && o.name.toLowerCase() === name.trim().toLowerCase())) return setError('Ya tienes un bolsillo con ese nombre.')
    if (kind === 'spend') {
      const data = { name: name.trim(), kind, limit: n, period, categories: cats, color }
      if (isNew) await addPocket(data)
      else await updatePocket(pocket!.id, data)
    } else {
      const data = { name: name.trim(), kind, target: n > 0 ? n : undefined, color, accountId: accountId === 'none' ? undefined : accountId }
      if (isNew) await addPocket({ ...data, saved: initialN })
      else await updatePocket(pocket!.id, data)
    }
    onClose()
  }

  return (
    <Sheet title={isNew ? (kind === 'spend' ? 'Bolsillo para gastar' : 'Bolsillo para ahorrar') : `Editar ${pocket!.name}`} onClose={onClose}>
      {isNew && kind === 'spend' && (
        <div className="mb-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => suggest(s)} className={`rounded-full border px-3 py-1 text-xs ${name === s ? 'border-brand text-brand-soft' : 'border-line text-muted'}`}>
              {s}
            </button>
          ))}
        </div>
      )}
      <label className="text-xs text-muted" htmlFor="pk-name">
        Nombre del bolsillo
      </label>
      <input id="pk-name" value={name} onChange={(e) => (setName(e.target.value), setError(''))} maxLength={24} placeholder={kind === 'spend' ? 'Ej. Comida' : 'Ej. Viaje, Imprevistos'} className={input} />

      <label className="mt-3 block text-xs text-muted" htmlFor="pk-amount">
        {kind === 'spend' ? `Tope por ${period === 'half' ? 'quincena' : 'mes'} (COP)` : 'Meta (opcional)'}
      </label>
      <input id="pk-amount" value={n ? formatCop(n) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />

      {kind === 'spend' && (
        <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Cada cuánto se reinicia el tope">
          {([['month', 'Cada mes'], ['half', 'Cada quincena']] as const).map(([id, label]) => (
            <button key={id} role="radio" aria-checked={period === id} onClick={() => setPeriod(id)} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${period === id ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}>
              {label}
            </button>
          ))}
        </div>
      )}
      {kind === 'spend' && period === 'half' && <p className="mt-1 text-[11px] text-muted">El tope se reinicia el día 1 y el día 16 de cada mes.</p>}

      {kind === 'save' && (
        <>
          <p className="mt-3 text-xs font-semibold">¿En qué cuenta está esta plata?</p>
          <p className="text-[11px] text-muted">Así tu saldo "libre para gastar" descuenta lo apartado de la cuenta correcta.</p>
          <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Cuenta del bolsillo">
            {accounts.map((a) => (
              <button key={a.id} role="radio" aria-checked={accountId === a.id} onClick={() => setAccountId(a.id)} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${accountId === a.id ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}>
                {a.name}
              </button>
            ))}
            <button role="radio" aria-checked={accountId === 'none'} onClick={() => setAccountId('none')} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${accountId === 'none' ? 'border-warn bg-warn/10 text-warn' : 'border-line bg-elevated text-muted'}`}>
              Aún no lo sé
            </button>
          </div>
        </>
      )}

      {kind === 'save' && isNew && (
        <>
          <label className="mt-3 block text-xs text-muted" htmlFor="pk-initial">
            ¿Cuánto vas a apartar de una vez? (opcional)
          </label>
          <input id="pk-initial" value={initialN ? formatCop(initialN) : ''} onChange={(e) => setInitial(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
        </>
      )}

      {kind === 'spend' && (
        <>
          <p className="mt-4 text-xs text-muted">¿Qué categorías cubre? Lo que gastes en ellas se descuenta de este bolsillo.</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Categorías del bolsillo">
            {allCats.map((c) => {
              const other = takenBy(c)
              const on = cats.includes(c)
              return (
                <button key={c} disabled={!!other} onClick={() => setCats(on ? cats.filter((x) => x !== c) : [...cats, c])} aria-pressed={on} title={other ? `Ya está en ${other.name}` : undefined} className={`rounded-full border px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${on ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}>
                  {c}
                  {other && <span className="ml-1 text-[10px]">({other.name})</span>}
                </button>
              )
            })}
          </div>
        </>
      )}

      <p className="mt-4 text-xs text-muted">Color</p>
      <div className="mt-2 flex gap-2.5" role="radiogroup" aria-label="Color del bolsillo">
        {POCKET_COLORS.map((c) => (
          <button key={c} role="radio" aria-checked={color === c} aria-label={`Color ${c}`} onClick={() => setColor(c)} className={`size-7 rounded-full border-2 ${color === c ? 'border-ink' : 'border-transparent'}`} style={{ background: c }} />
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void save()} disabled={!valid} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        {isNew ? 'Crear bolsillo' : 'Guardar'}
      </button>

      {!isNew &&
        (confirm ? (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
            <span className="flex-1">{kind === 'save' && (pocket!.saved ?? 0) > 0 ? `¿Borrarlo? Tenía ${formatCop(pocket!.saved ?? 0)} apartados.` : '¿Borrar este bolsillo?'}</span>
            <button onClick={() => setConfirm(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
              No
            </button>
            <button
              onClick={async () => {
                await deletePocket(pocket!.id)
                onClose()
              }}
              className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
            >
              Borrar
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirm(true)} className="mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
            <Trash2 size={13} /> Borrar bolsillo
          </button>
        ))}
    </Sheet>
  )
}

function MoneySheet({ pocket, onClose }: { pocket: Pocket; onClose: () => void }) {
  const [amount, setAmount] = useState('')
  const n = Number(amount.replace(/\D/g, '') || 0)
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const pockets = useLiveQuery(() => db.pockets.toArray())
  const loans = useLiveQuery(() => db.loans.toArray())
  const account = accounts?.find((a) => a.id === pocket.accountId)
  const free = accounts && pockets && loans && account ? summarizeMoney(accounts, pockets, loans).perAccount.get(account.id)?.free : undefined
  return (
    <Sheet title={pocket.name} onClose={onClose}>
      <p className="tabular text-sm text-muted">Tienes apartados {formatCop(pocket.saved ?? 0)}</p>
      <label className="mt-4 block text-xs text-muted" htmlFor="mv">
        ¿Cuánto?
      </label>
      <input id="mv" value={n ? formatCop(n) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
      {account ? (
        <p className={`tabular mt-1 text-[11px] ${free !== undefined && n > free ? 'text-warn' : 'text-muted'}`}>
          Esta plata está en {account.name}
          {free !== undefined ? `, que tiene ${formatCop(free)} libres.` : '.'}
          {free !== undefined && n > free ? ' Estás apartando más de lo libre: revisa el saldo de la cuenta.' : ''}
        </p>
      ) : (
        <p className="mt-1 text-[11px] text-warn">Este bolsillo aún no tiene cuenta: edítalo (toca su nombre) para asignarle una.</p>
      )}
      <p className="mt-1 text-[11px] text-muted">Apartar es una reserva en la app: la plata sigue en su cuenta, no se mueve sola.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          onClick={async () => {
            await movePocketMoney(pocket.id, -n)
            onClose()
          }}
          disabled={n <= 0}
          className="rounded-2xl bg-elevated py-3 text-sm font-semibold disabled:opacity-40"
        >
          Sacar
        </button>
        <button
          onClick={async () => {
            await movePocketMoney(pocket.id, n)
            onClose()
          }}
          disabled={n <= 0}
          className="rounded-2xl bg-income py-3 font-display text-sm font-bold text-bg disabled:bg-elevated disabled:text-muted"
        >
          Apartar
        </button>
      </div>
    </Sheet>
  )
}

const PRESETS: { label: string; split: [number, number, number] }[] = [
  { label: '50/30/20', split: [50, 30, 20] },
  { label: '60/30/10', split: [60, 30, 10] },
  { label: '70/20/10', split: [70, 20, 10] },
]

/** Calculadora: cómo repartir lo que te llega, por tus bolsillos o con una regla clásica. */
function Split({ pockets }: { pockets: PocketStat[] }) {
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState<'pockets' | number>(pockets.length > 0 ? 'pockets' : 0)
  const n = Number(amount.replace(/\D/g, '') || 0)
  const total = pockets.reduce((s, p) => s + monthlyLimit(p.pocket), 0)

  const rows =
    mode === 'pockets'
      ? pockets.map((p) => ({ label: p.pocket.name, pct: total > 0 ? Math.round((monthlyLimit(p.pocket) / total) * 100) : 0, value: total > 0 ? (n * monthlyLimit(p.pocket)) / total : 0, color: p.pocket.color ?? POCKET_COLORS[0] }))
      : [
          { label: 'Gastos', pct: PRESETS[mode].split[0], value: (n * PRESETS[mode].split[0]) / 100, color: POCKET_COLORS[0] },
          { label: 'Ahorro', pct: PRESETS[mode].split[1], value: (n * PRESETS[mode].split[1]) / 100, color: POCKET_COLORS[3] },
          { label: 'Libre', pct: PRESETS[mode].split[2], value: (n * PRESETS[mode].split[2]) / 100, color: POCKET_COLORS[4] },
        ]

  return (
    <section className="space-y-3 rounded-3xl border border-line bg-surface p-4">
      <h2 className="h-mark font-display text-base font-bold">Repartir lo que te llega</h2>
      <div className="flex flex-wrap gap-1.5">
        {pockets.length > 0 && (
          <button onClick={() => setMode('pockets')} aria-pressed={mode === 'pockets'} className={`rounded-full border px-3 py-1 text-xs font-medium ${mode === 'pockets' ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line text-muted'}`}>
            Según mis bolsillos
          </button>
        )}
        {PRESETS.map((p, i) => (
          <button key={p.label} onClick={() => setMode(i)} aria-pressed={mode === i} className={`rounded-full border px-3 py-1 text-xs font-medium ${mode === i ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line text-muted'}`}>
            {p.label}
          </button>
        ))}
      </div>
      <input value={n ? formatCop(n) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="¿Cuánto te llegó? $ 0" aria-label="Monto a repartir" className={`tabular ${input} mt-0`} />
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between py-2 text-sm">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: r.color }} />
              {r.label} <span className="text-xs text-muted">{r.pct}%</span>
            </span>
            <span className="tabular font-semibold">{formatCop(r.value)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
