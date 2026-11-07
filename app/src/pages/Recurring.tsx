import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Repeat } from 'lucide-react'
import { categoryIcon } from '../lib/categoryIcons'
import { useState } from 'react'
import { EmptyState } from '../components/Scenes'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { defaultAccountFor } from '../lib/accounts'
import { useCategories } from '../lib/categories'
import { db, type Account, type Recurring } from '../lib/db'
import { formatCop } from '../lib/format'
import { FREQ_LABEL, firstRun, runRecurring } from '../lib/recurring'
import { nowMs } from '../lib/clock'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'
const dateFmt = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })
const isoDay = (ts: number) => new Date(ts - new Date(ts).getTimezoneOffset() * 60_000).toISOString().slice(0, 10)

export function RecurringPage() {
  const items = useLiveQuery(() => db.recurring.orderBy('nextRun').toArray())
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const [editing, setEditing] = useState<Recurring | 'new' | null>(null)
  const accountName = new Map(accounts?.map((a) => [a.id, a.name]))

  return (
    <SubPage
      title="Recurrentes"
      right={
        <button onClick={() => setEditing('new')} className="flex items-center gap-1 rounded-full bg-brand px-3 py-2 text-xs font-bold text-white active:scale-95">
          <Plus size={14} /> Nuevo
        </button>
      }
    >
      <p className="text-sm text-muted">Lo que entra o sale siempre igual (tu mesada, una suscripción) se anota solo en la fecha. Si abres la app días después, se anotan los que faltaban.</p>

      {items && items.length === 0 && (
        <EmptyState who="rufo" bubble="Lo que se repite, que se anote solo" title="Aún no tienes ninguno" text="Crea el de tu mesada para no volver a anotarla a mano." />
      )}

      <ul className="space-y-2">
        {items?.map((r) => {
          const out = r.type === 'expense'
          const Icon = categoryIcon(r.category, out)
          return (
            <li key={r.id}>
              <button onClick={() => setEditing(r)} className={`flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left active:bg-elevated ${r.active ? '' : 'opacity-50'}`}>
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${out ? 'bg-expense/15 text-expense' : 'bg-income/15 text-income'}`}><Icon size={18} strokeWidth={1.9} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.name}</span>
                  <span className="block text-[11px] text-muted">
                    {FREQ_LABEL[r.freq]} · {accountName.get(r.accountId) ?? '—'} · {r.active ? `próxima: ${dateFmt.format(r.nextRun)}` : 'en pausa'}
                  </span>
                </span>
                <span className={`tabular text-sm font-semibold ${out ? 'text-expense' : 'text-income'}`}>
                  {out ? '−' : '+'}
                  {formatCop(r.amount)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {editing && accounts && <RecurringSheet rec={editing === 'new' ? undefined : editing} accounts={accounts} onClose={() => setEditing(null)} />}
    </SubPage>
  )
}

function RecurringSheet({ rec, accounts, onClose }: { rec?: Recurring; accounts: Account[]; onClose: () => void }) {
  const CATS = { income: useCategories('income'), expense: useCategories('expense') }
  const [name, setName] = useState(rec?.name ?? 'Mesada')
  const [type, setType] = useState<Recurring['type']>(rec?.type ?? 'income')
  const [amount, setAmount] = useState(rec ? String(rec.amount) : '')
  const [category, setCategory] = useState(rec?.category ?? CATS.income[0])
  const [accountId, setAccountId] = useState(rec?.accountId ?? defaultAccountFor(accounts, 'income')?.id)
  const [freq, setFreq] = useState<Recurring['freq']>(rec?.freq ?? 'monthly')
  const [date, setDate] = useState(isoDay(rec?.nextRun ?? nowMs()))
  const [active, setActive] = useState(rec?.active ?? true)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const n = Number(amount.replace(/\D/g, '') || 0)
  const valid = name.trim() !== '' && n > 0 && accountId !== undefined && !Number.isNaN(firstRun(date))

  const save = async () => {
    if (!valid || accountId === undefined) return
    const data = { name: name.trim(), type, amount: n, category: CATS[type].includes(category) ? category : CATS[type][0], accountId, freq, nextRun: firstRun(date), active }
    if (rec) await db.recurring.update(rec.id, data)
    else await db.recurring.add(data)
    await runRecurring()
    onClose()
  }

  const chip = (on: boolean) => `rounded-full border px-3.5 py-1.5 text-xs font-medium ${on ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`

  return (
    <Sheet title={rec ? 'Editar recurrente' : 'Nuevo recurrente'} onClose={onClose}>
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-elevated p-1">
        {(['income', 'expense'] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              setType(t)
              setCategory(CATS[t][0])
            }}
            aria-pressed={type === t}
            className={`rounded-xl py-2 text-sm font-semibold ${type === t ? (t === 'income' ? 'bg-income text-bg' : 'bg-expense text-bg') : 'text-muted'}`}
          >
            {t === 'income' ? 'Ingreso' : 'Gasto'}
          </button>
        ))}
      </div>

      <label className="mt-3 block text-xs text-muted" htmlFor="rn">
        Nombre
      </label>
      <input id="rn" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} className={input} />

      <label className="mt-3 block text-xs text-muted" htmlFor="ra">
        Monto (COP)
      </label>
      <input id="ra" value={n ? formatCop(n) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />

      <p className="mt-3 text-xs text-muted">Categoría</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {CATS[type].map((c) => (
          <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={chip(category === c)}>
            {c}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted">Cuenta</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {accounts.map((a) => (
          <button key={a.id} onClick={() => setAccountId(a.id)} aria-pressed={accountId === a.id} className={chip(accountId === a.id)}>
            {a.name}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted">Cada cuánto</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {(Object.keys(FREQ_LABEL) as Recurring['freq'][]).map((f) => (
          <button key={f} onClick={() => setFreq(f)} aria-pressed={freq === f} className={chip(freq === f)}>
            {FREQ_LABEL[f]}
          </button>
        ))}
      </div>

      <label className="mt-3 block text-xs text-muted" htmlFor="rd">
        {rec ? 'Próxima fecha' : 'Primera fecha'}
      </label>
      <input id="rd" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />

      {rec && (
        <button role="switch" aria-checked={active} onClick={() => setActive((a) => !a)} className="mt-3 flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-sm font-semibold">
          <span className="flex items-center gap-2">
            <Repeat size={15} /> Activo
          </span>
          <span className={`flex h-6 w-11 items-center rounded-full p-0.5 ${active ? 'bg-income' : 'bg-line'}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${active ? 'translate-x-5' : ''}`} />
          </span>
        </button>
      )}

      <button onClick={() => void save()} disabled={!valid} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Guardar
      </button>

      {rec &&
        (confirmDelete ? (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
            <span className="flex-1">¿Borrar? Lo ya anotado se queda.</span>
            <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
              No
            </button>
            <button
              onClick={async () => {
                await db.recurring.delete(rec.id)
                onClose()
              }}
              className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
            >
              Borrar
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="mt-3 w-full py-2 text-xs text-muted">
            Borrar recurrente
          </button>
        ))}
    </Sheet>
  )
}
