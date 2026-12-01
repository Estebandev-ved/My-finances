import { SkelList } from '../components/Skeletons'
import { AnimatedList } from '../components/AnimatedList'
import { useLiveQuery } from 'dexie-react-hooks'
import { categoryIcon } from '../lib/categoryIcons'
import { feelingEmoji, feelingLabel } from '../lib/cooler'
import { Camera, ExternalLink, HandCoins, MapPin, PiggyBank, Pencil, Search, SlidersHorizontal, Trash2, Undo2, UserMinus, UserPlus, X, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../components/Character'
import { EmptyState } from '../components/Scenes'
import { Sheet } from '../components/Sheet'
import { db, type Trail, type TrailKind, type Tx } from '../lib/db'
import { formatCop, formatLongDate, formatSigned, relativeDay, startOfDay } from '../lib/format'
import { useFeatures } from '../lib/features'
import { mapsUrl, placeName } from '../lib/geo'
import { loadPhoto } from '../lib/receipts'
import { deleteTx, restoreTx } from '../lib/transactions'
import { SwipeToDelete } from '../components/SwipeToDelete'
import { offerUndo } from '../lib/undo'
import { useNow } from '../lib/clock'

const DAY = 86_400_000

type TypeFilter = 'all' | Tx['type']
type Period = 'month' | '30d' | 'all'

const TYPE_FILTERS: { id: TypeFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'income', label: 'Ingresos' },
  { id: 'expense', label: 'Gastos' },
  { id: 'sale', label: 'Ventas' },
]
const PERIODS: { id: Period; label: string }[] = [
  { id: 'month', label: 'Este mes' },
  { id: '30d', label: '30 días' },
  { id: 'all', label: 'Todo' },
]

const time = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' })

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${on ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-surface text-muted'}`}
    >
      {children}
    </button>
  )
}

/** Cómo se muestra cada tipo de rastro. Ninguno cuenta como ingreso ni gasto. */
const TRAIL: Record<TrailKind, { label: string; icon: LucideIcon; tone: string }> = {
  'loan-out': { label: 'Plata prestada', icon: HandCoins, tone: 'bg-warn/15 text-warn' },
  'loan-payment': { label: 'Te abonaron del préstamo', icon: Undo2, tone: 'bg-income/15 text-income' },
  'adjust-up': { label: 'Ajuste de saldo (+)', icon: SlidersHorizontal, tone: 'bg-income/15 text-income' },
  'adjust-down': { label: 'Ajuste de saldo (−)', icon: SlidersHorizontal, tone: 'bg-expense/15 text-expense' },
  'loan-back': { label: 'Te devolvieron el préstamo', icon: Undo2, tone: 'bg-income/15 text-income' },
  'loan-removed': { label: 'Préstamo borrado', icon: X, tone: 'bg-elevated text-muted' },
  'credit-new': { label: 'Fiado anotado', icon: UserPlus, tone: 'bg-warn/15 text-warn' },
  'credit-removed': { label: 'Fiado borrado', icon: UserMinus, tone: 'bg-elevated text-muted' },
  'debt-payment': { label: 'Pagaste a', icon: PiggyBank, tone: 'bg-income/15 text-income' },
}

function TrailRow({ r, account }: { r: Trail; account?: string }) {
  const { label, icon: Icon, tone } = TRAIL[r.kind]
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${tone}`}>
        <Icon size={17} strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {label}: {r.person}
        </span>
        <span className="block truncate text-[11px] text-muted">
          {[r.note, account, time.format(r.date), 'No cuenta como gasto ni ingreso'].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="tabular text-sm font-semibold text-muted">{formatCop(r.amount)}</span>
    </li>
  )
}

export function Movements() {
  const navigate = useNavigate()
  const transactions = useLiveQuery(() => db.transactions.orderBy('date').reverse().toArray())
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const debts = useLiveQuery(() => db.debts.toArray())
  const trail = useLiveQuery(() => db.trail.orderBy('date').reverse().toArray())
  const [type, setType] = useState<TypeFilter>('all')
  const [period, setPeriod] = useState<Period>('30d')
  const [accountId, setAccountId] = useState<number | 'all'>('all')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const { on: feat } = useFeatures()
  const [tag, setTag] = useState<string | null>(null)

  const accountName = useMemo(() => new Map(accounts?.map((a) => [a.id, a.name])), [accounts])
  const cardName = useMemo(() => new Map(debts?.map((d) => [d.id, d.name])), [debts])
  /** Dónde se pagó: la cuenta o, si fue con tarjeta de crédito, la tarjeta */
  const whereOf = useCallback((t: Tx) => (t.cardId != null ? `Tarjeta ${cardName.get(t.cardId) ?? ''}`.trim() : accountName.get(t.accountId)), [accountName, cardName])

  const clock = useNow()
  const view = useMemo(() => {
    if (!transactions || !trail) return null
    const now = clock
    const monthStart = new Date(now)
    monthStart.setDate(1)
    monthStart.setHours(0, 0, 0, 0)
    const from = period === 'month' ? monthStart.getTime() : period === '30d' ? now - 30 * DAY : 0

    const q = query.trim().toLowerCase().replace(/^#/, '')
    const matches = (t: Tx) => !q || [t.note, t.category, whereOf(t), ...(t.tags ?? []), String(t.amount)].some((v) => v?.toLowerCase().includes(q))

    const list = transactions.filter((t) => t.date >= from && (type === 'all' || t.type === type) && (accountId === 'all' || t.accountId === accountId) && (!tag || t.tags?.includes(tag)) && matches(t))
    const entries = list.filter((t) => t.type !== 'expense').reduce((s, t) => s + t.amount, 0)
    const exits = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

    // El rastro de préstamos y fiados solo se muestra sin filtros de tipo o etiqueta; no suma a entradas ni salidas
    const traces = type === 'all' && !tag ? trail.filter((r) => r.date >= from && (accountId === 'all' || r.accountId === accountId) && (!q || [r.person, r.note, TRAIL[r.kind].label, String(r.amount)].some((v) => v?.toLowerCase().includes(q)))) : []

    type Row = { k: 'tx'; t: Tx } | { k: 'tr'; r: Trail }
    const rows: Row[] = [...list.map((t): Row => ({ k: 'tx', t })), ...traces.map((r): Row => ({ k: 'tr', r }))].sort((a, z) => (z.k === 'tx' ? z.t.date : z.r.date) - (a.k === 'tx' ? a.t.date : a.r.date))
    const groups: { day: number; items: Tx[]; rows: Row[] }[] = []
    for (const row of rows) {
      const date = row.k === 'tx' ? row.t.date : row.r.date
      const day = startOfDay(date)
      const last = groups[groups.length - 1]
      const g = last?.day === day ? last : (groups[groups.push({ day, items: [], rows: [] }) - 1])
      g.rows.push(row)
      if (row.k === 'tx') g.items.push(row.t)
    }
    return { list, count: rows.length, entries, exits, groups }
  }, [transactions, trail, type, period, accountId, query, tag, whereOf, clock])

  const selected = transactions?.find((t) => t.id === selectedId)
  const allTags = useMemo(() => {
    const count = new Map<string, number>()
    for (const t of transactions ?? []) for (const g of t.tags ?? []) count.set(g, (count.get(g) ?? 0) + 1)
    return [...count].sort((a, z) => z[1] - a[1]).slice(0, 12).map(([g]) => g)
  }, [transactions])
  const filtered = type !== 'all' || accountId !== 'all' || period !== '30d' || query !== '' || tag !== null
  const clear = () => {
    setType('all')
    setAccountId('all')
    setPeriod('30d')
    setQuery('')
    setTag(null)
  }

  return (
    <div className="space-y-4">
      <header className="rise flex items-center gap-3">
        <h1 className="flex-1 font-display text-2xl font-bold">Movimientos</h1>
        <Avatar name="rufo" size={44} />
      </header>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          placeholder="Buscar por nota, categoría, etiqueta o monto"
          aria-label="Buscar movimientos"
          className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-muted focus:border-brand"
        />
      </div>

      <div className="-mx-4 space-y-2 px-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Periodo">
          {PERIODS.map((p) => (
            <Chip key={p.id} on={period === p.id} onClick={() => setPeriod(p.id)}>
              {p.label}
            </Chip>
          ))}
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Tipo">
          {TYPE_FILTERS.filter((f) => f.id !== 'sale' || feat.business).map((f) => (
            <Chip key={f.id} on={type === f.id} onClick={() => setType(f.id)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Cuenta">
          <Chip on={accountId === 'all'} onClick={() => setAccountId('all')}>
            Todas las cuentas
          </Chip>
          {accounts?.map((a) => (
            <Chip key={a.id} on={accountId === a.id} onClick={() => setAccountId(a.id)}>
              {a.name}
            </Chip>
          ))}
        </div>
        {allTags.length > 0 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Etiquetas">
            {allTags.map((g) => (
              <Chip key={g} on={tag === g} onClick={() => setTag(tag === g ? null : g)}>
                #{g}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {!view ? (
        <SkelList rows={6} />
      ) : (
        <>
          <section className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-surface p-3 text-center">
            <div>
              <p className="text-[11px] text-muted">Entradas</p>
              <p className="tabular text-sm font-semibold text-income">{formatSigned(view.entries, '+')}</p>
            </div>
            <div>
              <p className="text-[11px] text-muted">Salidas</p>
              <p className="tabular text-sm font-semibold text-expense">{formatSigned(view.exits, '−')}</p>
            </div>
            <div>
              <p className="text-[11px] text-muted">Neto</p>
              <p className={`tabular text-sm font-semibold ${view.entries - view.exits < 0 ? 'text-expense' : 'text-ink'}`}>{formatCop(view.entries - view.exits)}</p>
            </div>
          </section>

          {view.count === 0 ? (
            filtered ? (
              <EmptyState who="rufo" mood="thinking" bubble="Con esos filtros no encontré nada" title="Nada por aquí" text="No hay movimientos con estos filtros." action={{ label: 'Quitar filtros', onClick: clear }} />
            ) : (
              <EmptyState bubble="¡Aquí no hay ni una moneda todavía!" title="Tus movimientos van a vivir aquí" text="Anota tu primer gasto o ingreso y empiezo a contarte en qué se va la plata." action={{ label: 'Anotar mi primer movimiento', to: '/nuevo' }} />
            )
          ) : (
            view.groups.map((g) => (
              <section key={g.day}>
                <div className="mb-1.5 flex items-baseline justify-between px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{relativeDay(g.day)}</h2>
                  {g.items.some((t) => t.type === 'expense') && <span className="tabular text-[11px] text-muted">Gastaste {formatCop(g.items.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0))}</span>}
                </div>
                <AnimatedList className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                  {g.rows.map((row) => {
                    if (row.k === 'tr') return <TrailRow key={`tr${row.r.id}`} r={row.r} account={row.r.accountId ? accountName.get(row.r.accountId) : undefined} />
                    const t = row.t
                    const out = t.type === 'expense'
                    const Icon = categoryIcon(t.category, out)
                    return (
                      <li key={t.id}>
                        <SwipeToDelete
                          label="Borrar"
                          onDelete={() => {
                            void deleteTx(t).then(() => offerUndo('Movimiento borrado', () => restoreTx(t)))
                          }}
                        >
                        <button onClick={() => setSelectedId(t.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevated">
                          <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${out ? 'bg-expense/15 text-expense' : 'bg-income/15 text-income'}`}>
                            <Icon size={17} strokeWidth={1.9} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{t.note ?? t.category}</span>
                            <span className="flex items-center gap-1 text-[11px] text-muted">
                              <span className="truncate">
                                {[t.note ? t.category : null, whereOf(t) ?? '—', time.format(t.date)].filter(Boolean).join(' · ')}
                              </span>
                              {t.hasPhoto && <Camera size={11} className="shrink-0" aria-label="Tiene foto" />}
                              {t.place && <MapPin size={11} className="shrink-0" aria-label="Tiene lugar" />}
                              {t.mood && feelingEmoji(t.mood) && (
                                <span className="shrink-0" role="img" aria-label={`Te sentías ${feelingLabel(t.mood)?.toLowerCase()}`}>
                                  {feelingEmoji(t.mood)}
                                </span>
                              )}
                            </span>
                            {t.tags && <span className="block truncate text-[11px] text-brand-soft">{t.tags.map((g) => `#${g}`).join(' ')}</span>}
                          </span>
                          <span className={`tabular text-sm font-semibold ${out ? 'text-expense' : 'text-income'}`}>{formatSigned(t.amount, out ? '−' : '+')}</span>
                        </button>
                        </SwipeToDelete>
                      </li>
                    )
                  })}
                </AnimatedList>
              </section>
            ))
          )}
        </>
      )}

      {selected && (
        <DetailSheet
          tx={selected}
          account={whereOf(selected) ?? '—'}
          onClose={() => setSelectedId(null)}
          onEdit={() => navigate(`/nuevo?id=${selected.id}`)}
        />
      )}
    </div>
  )
}

function DetailSheet({ tx, account, onClose, onEdit }: { tx: Tx; account: string; onClose: () => void; onEdit: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [name, setName] = useState(tx.place?.name ?? '')
  const [looking, setLooking] = useState(false)
  const out = tx.type === 'expense'

  useEffect(() => {
    if (!tx.hasPhoto) return
    let url: string | null = null
    let cancelled = false
    void loadPhoto(tx.id).then((b) => {
      if (b && !cancelled) {
        url = URL.createObjectURL(b)
        setPhotoUrl(url)
      }
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [tx.id, tx.hasPhoto])

  const lookup = async () => {
    if (!tx.place) return
    setLooking(true)
    const n = await placeName(tx.place)
    setLooking(false)
    if (n) {
      setName(n)
      await db.transactions.update(tx.id, { place: { ...tx.place, name: n } })
    } else setName('No pude averiguar el nombre')
  }

  const remove = async () => {
    await deleteTx(tx)
    offerUndo('Movimiento borrado', () => restoreTx(tx))
    onClose()
  }

  return (
    <Sheet title={tx.category} onClose={onClose}>
      <>
        <p className={`tabular font-display text-3xl font-bold ${out ? 'text-expense' : 'text-income'}`}>{formatSigned(tx.amount, out ? '−' : '+')}</p>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Nota</dt>
            <dd className="max-w-[65%] truncate">{tx.note ?? '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Cuenta</dt>
            <dd>{account}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Fecha</dt>
            <dd>
              {formatLongDate(new Date(tx.date))}, {time.format(tx.date)}
            </dd>
          </div>
          {tx.tags && (
            <div className="flex justify-between">
              <dt className="text-muted">Etiquetas</dt>
              <dd className="text-brand-soft">{tx.tags.map((g) => `#${g}`).join(' ')}</dd>
            </div>
          )}
          {tx.place && (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Lugar</dt>
              <dd className="text-right">
                <a href={mapsUrl(tx.place)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-soft">
                  {name || 'Abrir en el mapa'} <ExternalLink size={12} />
                </a>
                {!name && (
                  <button onClick={() => void lookup()} disabled={looking} className="mt-0.5 block w-full text-[11px] text-muted underline-offset-2 hover:underline">
                    {looking ? 'Buscando…' : '¿Dónde fue?'}
                  </button>
                )}
              </dd>
            </div>
          )}
        </dl>
        {tx.hasPhoto && (
          <div className="mt-3">
            {photoUrl ? (
              <a href={photoUrl} target="_blank" rel="noopener noreferrer" aria-label="Ver la foto completa">
                <img src={photoUrl} alt="Foto del recibo" className="max-h-48 w-full rounded-xl border border-line object-cover" />
              </a>
            ) : (
              <p className="rounded-xl bg-elevated p-3 text-xs text-muted">La foto de este recibo está en otro teléfono: las fotos no van al respaldo en la nube.</p>
            )}
          </div>
        )}

        {confirming ? (
          <div className="mt-5 rounded-2xl border border-expense/40 bg-expense/10 p-4">
            <p className="text-sm">
              ¿Borrar este movimiento? A <b>{account}</b> {out ? 'se le devolverán' : 'se le restarán'} <b className="tabular">{formatCop(tx.amount)}</b>.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setConfirming(false)} className="rounded-xl bg-elevated py-2.5 text-sm font-semibold">
                No, dejarlo
              </button>
              <button onClick={() => void remove()} className="rounded-xl bg-expense py-2.5 text-sm font-bold text-bg">
                Sí, borrar
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button onClick={onEdit} className="flex items-center justify-center gap-2 rounded-2xl bg-elevated py-3 text-sm font-semibold">
              <Pencil size={16} /> Editar
            </button>
            <button onClick={() => setConfirming(true)} className="flex items-center justify-center gap-2 rounded-2xl border border-expense/40 py-3 text-sm font-semibold text-expense">
              <Trash2 size={16} /> Borrar
            </button>
          </div>
        )}
      </>
    </Sheet>
  )
}
