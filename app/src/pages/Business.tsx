import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarCheck, HandCoins, Pencil, Plus, ShoppingBasket, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, ResponsiveContainer, XAxis } from 'recharts'
import { BusinessBadge } from '../components/BusinessBadge'
import { Character, SpeechBubble } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { BUSINESS_ICONS, addCredit, collectCredit, creditLeft, createBusiness, deleteBusiness, removeCredit, restoreCredit, updateBusiness, useBusinesses, type BusinessView } from '../lib/business'
import { addDaySale, defaultSaleAccount, profitNote, saleDate, SALE_DAYS, type SaleDay } from '../lib/businessDay'
import { db, type BusinessId, type Credit, type Tx } from '../lib/db'
import { formatCop, relativeDay, startOfDay } from '../lib/format'
import { useNow } from '../lib/clock'
import { offerUndo } from '../lib/undo'

const DAY = 86_400_000

type Period = 'today' | '7d' | 'month'
const PERIODS: { id: Period; label: string }[] = [
  { id: 'today', label: 'Hoy' },
  { id: '7d', label: '7 días' },
  { id: 'month', label: 'Este mes' },
]

const weekday = new Intl.DateTimeFormat('es-CO', { weekday: 'narrow' })

const sum = (txs: Tx[]) => txs.reduce((s, t) => s + t.amount, 0)

function periodStart(period: Period, now: number) {
  if (period === 'today') return startOfDay(now)
  if (period === '7d') return startOfDay(now - 6 * DAY)
  const d = new Date(now)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function BusinessPage() {
  const transactions = useLiveQuery(() => db.transactions.toArray())
  const credits = useLiveQuery(() => db.credits.toArray())
  const [period, setPeriod] = useState<Period>('7d')
  const [creditSheet, setCreditSheet] = useState(false)
  const [collecting, setCollecting] = useState<Credit | null>(null)
  const businesses = useBusinesses()
  const [editing, setEditing] = useState<BusinessView | 'new' | null>(null)
  const [daySale, setDaySale] = useState<BusinessView | null>(null)

  const clock = useNow()
  const data = useMemo(() => {
    if (!transactions || !credits || !businesses) return null
    const now = clock
    const from = periodStart(period, now)

    const stats = businesses.map((b) => {
      // También cuentan los ingresos anotados con la categoría del negocio
      const sales = transactions.filter((t) => (t.type === 'sale' || t.type === 'income') && t.category === b.saleCat)
      const costs = transactions.filter((t) => t.type === 'expense' && t.category === b.costCat)
      const salesIn = sum(sales.filter((t) => t.date >= from))
      const costsIn = sum(costs.filter((t) => t.date >= from))
      const profit = salesIn - costsIn
      const week = Array.from({ length: 7 }, (_, i) => {
        const day = startOfDay(now - (6 - i) * DAY)
        return { label: weekday.format(day), v: sum(sales.filter((t) => startOfDay(t.date) === day)) }
      })
      const owed = credits.filter((c) => c.business === b.id && !c.paidAt).reduce((s, c) => s + creditLeft(c), 0)
      return { b, sales: salesIn, costs: costsIn, profit, margin: salesIn > 0 ? (profit / salesIn) * 100 : null, week, owed }
    })

    const pending = credits.filter((c) => !c.paidAt).sort((a, z) => a.date - z.date)
    return { stats, pending, owedTotal: pending.reduce((s, c) => s + creditLeft(c), 0) }
  }, [transactions, credits, period, businesses, clock])

  const best = data
    ? [...data.stats].filter((s) => s.margin !== null).sort((a, z) => (z.margin ?? 0) - (a.margin ?? 0))
    : []

  return (
    <div className="space-y-5">
      <header className="rise flex items-center gap-3">
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold">Negocios</h1>
          <p className="text-xs text-muted">{businesses?.length ? businesses.map((b) => b.name).join(', ') : 'Crea tu primer negocio'}</p>
        </div>
        <button onClick={() => setEditing('new')} className="flex items-center gap-1 rounded-full bg-brand px-3 py-2 text-xs font-bold text-white active:scale-95">
          <Plus size={14} /> Negocio
        </button>
      </header>

      <div className="flex gap-2" aria-label="Periodo">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPeriod(p.id)}
            aria-pressed={period === p.id}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${period === p.id ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-surface text-muted'}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="space-y-3">
          <div className="skeleton h-64" />
          <div className="skeleton h-64" />
        </div>
      ) : (
        <>
          {data.stats.length === 0 && (
            <div className="flex flex-col items-center rounded-3xl border border-line bg-surface px-5 py-8 text-center">
              <Character name="don-preston" className="w-36 rounded-3xl opacity-90" />
              <p className="mt-4 font-display text-lg font-bold">Crea tu primer negocio</p>
              <p className="mt-1 text-sm text-muted">Ponle el nombre que quieras (empanadas, tatuajes, ropa…). Aquí verás sus ventas, costos, ganancia y fiados.</p>
              <button onClick={() => setEditing('new')} className="mt-4 rounded-2xl bg-brand px-6 py-3 font-display font-bold text-white active:scale-95">
                Crear negocio
              </button>
            </div>
          )}

          {best.length >= 2 && best[0].margin !== best[1].margin && (
            <SpeechBubble name={best[0].b.character ?? 'don-preston'}>
              <b>{best[0].b.label}</b> es tu negocio más rentable: margen de <b className="tabular text-income">{best[0].margin!.toFixed(0)}%</b> contra{' '}
              <span className="tabular">{best[1].margin!.toFixed(0)}%</span> de {best[1].b.label.toLowerCase()}.
            </SpeechBubble>
          )}

          {data.stats.map((s, i) => (
            <BusinessCard key={s.b.id} stat={s} delay={i * 60} onEdit={() => setEditing(s.b)} onDaySale={() => setDaySale(s.b)} />
          ))}

          {data.stats.length > 0 && (
          <section className="rise">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="h-mark font-display text-base font-bold">Fiado</h2>
              <button onClick={() => setCreditSheet(true)} className="flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white active:scale-95">
                <Plus size={14} /> Nuevo fiado
              </button>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-muted">Te deben en total</p>
              <p className={`tabular font-display text-2xl font-bold ${data.owedTotal ? 'text-warn' : 'text-ink'}`}>{formatCop(data.owedTotal)}</p>
              <p className="mt-0.5 text-[11px] text-muted">No cuenta como ganancia hasta que lo cobres.</p>

              {data.pending.length === 0 ? (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                  <HandCoins size={16} /> Nadie te debe nada. ¡Así da gusto!
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {data.pending.map((c) => {
                    const biz = businesses?.find((x) => x.id === c.business)
                    return (
                      <li key={c.id}>
                        <button onClick={() => setCollecting(c)} className="flex w-full items-center gap-3 py-2.5 text-left">
                          {biz ? <BusinessBadge b={biz} size={36} /> : <span className="size-9 rounded-full bg-elevated" />}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{c.person}</span>
                            <span className="block text-[11px] text-muted">
                              {biz?.label ?? 'Negocio borrado'} · {relativeDay(c.date)}
                            </span>
                          </span>
                          <span className="tabular text-sm font-semibold text-warn">{formatCop(creditLeft(c))}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
          )}
        </>
      )}

      {creditSheet && businesses && <NewCreditSheet businesses={businesses} onClose={() => setCreditSheet(false)} />}
      {collecting && <CollectSheet credit={collecting} business={businesses?.find((x) => x.id === collecting.business)} onClose={() => setCollecting(null)} />}
      {daySale && <DaySaleSheet business={daySale} onClose={() => setDaySale(null)} />}
      {editing && <BusinessSheet business={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

interface Stat {
  b: BusinessView
  sales: number
  costs: number
  profit: number
  margin: number | null
  week: { label: string; v: number }[]
  owed: number
}

function BusinessCard({ stat, delay, onEdit, onDaySale }: { stat: Stat; delay: number; onEdit: () => void; onDaySale: () => void }) {
  const { b, sales, costs, profit, margin, week, owed } = stat
  const note = profitNote(sales, costs)
  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-3">
        <BusinessBadge b={b} size={52} />
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1.5 font-display text-lg font-bold leading-tight">
            {b.label}
            <button aria-label={`Editar ${b.label}`} onClick={onEdit} className="text-muted">
              <Pencil size={13} />
            </button>
          </h2>
          <p className="text-[11px] text-muted">{owed > 0 ? `Por cobrar: ${formatCop(owed)}` : 'Sin fiados pendientes'}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-muted">Margen</p>
          <p className={`tabular font-display text-xl font-bold ${margin === null ? 'text-muted' : margin < 0 ? 'text-expense' : 'text-income'}`}>{margin === null ? '—' : `${margin.toFixed(0)}%`}</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-elevated py-2.5">
          <dt className="text-[11px] text-muted">Ventas</dt>
          <dd className="tabular text-sm font-semibold">{formatCop(sales)}</dd>
        </div>
        <div className="rounded-xl bg-elevated py-2.5">
          <dt className="text-[11px] text-muted">Costos</dt>
          <dd className="tabular text-sm font-semibold text-expense">{formatCop(costs)}</dd>
        </div>
        <div className="rounded-xl bg-elevated py-2.5">
          <dt className="text-[11px] text-muted">Ganancia</dt>
          <dd className={`tabular text-sm font-semibold ${note?.kind === 'no-sales' ? 'text-muted' : profit < 0 ? 'text-warn' : 'text-income'}`}>{note?.kind === 'no-sales' ? '—' : formatCop(profit)}</dd>
        </div>
      </dl>

      {note && (
        <p className="mt-2 rounded-xl bg-warn/10 p-2.5 text-xs">
          {note.kind === 'no-sales' ? (
            <>
              Aún no anotas ventas en este periodo, por eso no calculo la ganancia. Lo que compraste ({formatCop(note.costs)}) se recupera cuando vendas. <b>Anota lo que vendiste.</b>
            </>
          ) : (
            <>Todavía te faltan {formatCop(note.missing)} de ventas para recuperar lo que invertiste en insumos. Es normal al empezar.</>
          )}
        </p>
      )}

      <div className="mt-3 h-20" role="img" aria-label={`Ventas de ${b.label.toLowerCase()} en los últimos 7 días`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={week} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#9a9aa5', fontSize: 10 }} />
            <Bar dataKey="v" fill="var(--color-brand)" radius={[5, 5, 0, 0]} minPointSize={2} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <button onClick={onDaySale} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-brand py-3 text-sm font-bold text-white active:scale-95">
        <CalendarCheck size={16} /> Anotar ventas del día
      </button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Link to={`/nuevo?tipo=sale&cat=${encodeURIComponent(b.saleCat)}`} className="flex items-center justify-center gap-1.5 rounded-2xl bg-elevated py-2.5 text-sm font-semibold active:scale-95">
          <Plus size={16} /> Una venta
        </Link>
        <Link to={`/nuevo?tipo=expense&cat=${encodeURIComponent(b.costCat)}`} className="flex items-center justify-center gap-1.5 rounded-2xl bg-elevated py-2.5 text-sm font-semibold active:scale-95">
          <ShoppingBasket size={16} /> Registrar costo
        </Link>
      </div>
    </section>
  )
}

/** Ventas del día: un solo total en vez de anotar producto por producto. */
function DaySaleSheet({ business, onClose }: { business: BusinessView; onClose: () => void }) {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const txs = useLiveQuery(() => db.transactions.where('type').equals('sale').toArray())
  const [day, setDay] = useState<SaleDay>('today')
  const [digits, setDigits] = useState('')
  const [accountId, setAccountId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const clock = useNow()
  const amount = Number(digits || 0)
  const account = accounts?.find((a) => a.id === accountId) ?? (accounts ? defaultSaleAccount(accounts) : undefined)
  const target = startOfDay(saleDate(day, clock))
  const already = sum((txs ?? []).filter((t) => t.category === business.saleCat && startOfDay(t.date) === target))

  const save = async () => {
    if (!account || amount <= 0 || busy) return
    setBusy(true)
    try {
      await addDaySale(business.saleCat, amount, account.id, day)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title={`Ventas del día · ${business.label}`} onClose={onClose}>
      <p className="text-sm text-muted">Anota el total de lo que vendiste, sin contar producto por producto.</p>

      <div className="mt-3 flex gap-2" role="group" aria-label="¿Qué día?">
        {SALE_DAYS.map((d) => (
          <button key={d.id} aria-pressed={day === d.id} onClick={() => setDay(d.id)} className={`min-h-11 rounded-full border px-4 text-sm ${day === d.id ? 'border-brand bg-brand/15 font-semibold text-brand-soft' : 'border-line bg-surface text-muted'}`}>
            {d.label}
          </button>
        ))}
      </div>

      <label className="mt-4 block text-xs text-muted" htmlFor="dsale">
        ¿Cuánto vendiste en total? (COP)
      </label>
      <input id="dsale" value={amount ? formatCop(amount) : ''} onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 9))} inputMode="numeric" placeholder="$ 0" className="tabular mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-3 text-lg outline-none placeholder:text-muted focus:border-brand" />
      {already > 0 && <p className="mt-1.5 text-xs text-warn">Ese día ya tienes {formatCop(already)} anotados en {business.label.toLowerCase()}. Lo nuevo se suma a eso.</p>}

      <p className="mt-4 text-xs text-muted">¿A qué cuenta entró la plata?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {accounts?.map((a) => (
          <button key={a.id} onClick={() => setAccountId(a.id)} aria-pressed={a.id === account?.id} className={`min-h-11 rounded-full border px-3.5 text-xs font-medium ${a.id === account?.id ? 'border-ink/60 bg-elevated text-ink' : 'border-line bg-surface text-muted'}`}>
            {a.name}
          </button>
        ))}
      </div>

      <button onClick={() => void save()} disabled={busy || !account || amount <= 0} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Anotar {amount ? formatCop(amount) : 'ventas'}
      </button>
    </Sheet>
  )
}

function NewCreditSheet({ businesses, onClose }: { businesses: BusinessView[]; onClose: () => void }) {
  const [business, setBusiness] = useState<BusinessId>(businesses[0]?.id ?? '')
  const [person, setPerson] = useState('')
  const [digits, setDigits] = useState('')
  const amount = Number(digits || 0)
  const canSave = person.trim().length > 0 && amount > 0

  const save = async () => {
    if (!canSave) return
    await addCredit({ business, person: person.trim(), amount })
    onClose()
  }

  return (
    <Sheet title="Nuevo fiado" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        {businesses.map((b) => (
          <button
            key={b.id}
            onClick={() => setBusiness(b.id)}
            aria-pressed={business === b.id}
            className={`flex items-center gap-2 rounded-2xl border p-2.5 text-sm font-semibold ${business === b.id ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}
          >
            <BusinessBadge b={b} size={30} />
            {b.label}
          </button>
        ))}
      </div>

      <label className="mt-4 block text-xs text-muted" htmlFor="person">
        ¿Quién te debe?
      </label>
      <input id="person" value={person} onChange={(e) => setPerson(e.target.value)} maxLength={30} placeholder="Nombre" className="mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />

      <label className="mt-3 block text-xs text-muted" htmlFor="amount">
        ¿Cuánto? (COP)
      </label>
      <input
        id="amount"
        value={amount ? formatCop(amount) : ''}
        onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
        inputMode="numeric"
        placeholder="$ 0"
        className="tabular mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand"
      />

      <button onClick={() => void save()} disabled={!canSave} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Anotar fiado
      </button>
    </Sheet>
  )
}

function CollectSheet({ credit, business: biz, onClose }: { credit: Credit; business?: BusinessView; onClose: () => void }) {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const [accountId, setAccountId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const account = accounts?.find((a) => a.id === accountId) ?? accounts?.find((a) => a.kind === 'cash') ?? accounts?.[0]

  const [busy, setBusy] = useState(false)
  const left = creditLeft(credit)
  const [digits, setDigits] = useState('')
  const pay = digits ? Math.min(Number(digits), left) : left
  const collect = async () => {
    if (!account || busy || pay <= 0) return
    setBusy(true)
    try {
      await collectCredit(credit, account.id, pay)
      onClose()
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    const trailId = await removeCredit(credit)
    offerUndo(`Fiado de ${credit.person} borrado`, () => restoreCredit(credit, trailId))
    onClose()
  }

  return (
    <Sheet title={`Fiado de ${credit.person}`} onClose={onClose}>
      <div className="flex items-center gap-3">
        {biz ? <BusinessBadge b={biz} size={48} /> : <span className="size-12 rounded-full bg-elevated" />}
        <div>
          <p className="tabular font-display text-2xl font-bold text-warn">{formatCop(left)}</p>
          <p className="text-xs text-muted">
            {biz?.label ?? 'Negocio borrado'} · {relativeDay(credit.date)}
            {credit.paid ? ` · ya abonó ${formatCop(credit.paid)} de ${formatCop(credit.amount)}` : ''}
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs text-muted">¿A qué cuenta te llegó la plata?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {accounts?.map((a) => (
          <button
            key={a.id}
            onClick={() => setAccountId(a.id)}
            aria-pressed={a.id === account?.id}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${a.id === account?.id ? 'border-ink/60 bg-elevated text-ink' : 'border-line bg-surface text-muted'}`}
          >
            {a.name}
          </button>
        ))}
      </div>

      <label className="mt-4 block text-xs text-muted" htmlFor="abono">
        ¿Cuánto te pagó? (déjalo vacío si pagó todo)
      </label>
      <input
        id="abono"
        value={digits ? formatCop(Number(digits)) : ''}
        onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
        inputMode="numeric"
        placeholder={formatCop(left)}
        className="tabular mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand"
      />

      <button onClick={() => void collect()} disabled={busy || !account || pay <= 0} className="mt-4 w-full rounded-2xl bg-income py-3 font-display font-bold text-bg disabled:opacity-50">
        {pay >= left ? 'Marcar como cobrado' : `Anotar abono de ${formatCop(pay)}`}
      </button>

      {confirmDelete ? (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
          <span className="flex-1">¿Borrar este fiado sin cobrarlo?</span>
          <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
            No
          </button>
          <button onClick={() => void remove()} className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg">
            Borrar
          </button>
        </div>
      ) : (
        <button onClick={() => setConfirmDelete(true)} className="mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
          <Trash2 size={13} /> Borrar fiado
        </button>
      )}
    </Sheet>
  )
}

/** Crear o editar un negocio: nombre e ícono. */
function BusinessSheet({ business, onClose }: { business?: BusinessView; onClose: () => void }) {
  const [name, setName] = useState(business?.name ?? '')
  const [icon, setIcon] = useState(business?.icon ?? 'store')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const save = async () => {
    const r = business ? await updateBusiness(business, name, icon) : await createBusiness(name, icon)
    if (r === 'ok') return onClose()
    setError(r === 'vacio' ? 'Escribe un nombre.' : 'Ya tienes un negocio con ese nombre.')
  }

  return (
    <Sheet title={business ? `Editar ${business.name}` : 'Nuevo negocio'} onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="bn">
        ¿Cómo se llama tu negocio?
      </label>
      <input id="bn" value={name} onChange={(e) => (setName(e.target.value), setError(''))} maxLength={24} placeholder="Ej. Empanadas, Tatuajes, Ropa" className="mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />
      {error && (
        <p role="alert" className="mt-2 text-sm text-expense">
          {error}
        </p>
      )}

      <p className="mt-4 text-xs text-muted">Elige un ícono</p>
      <div className="mt-2 grid grid-cols-6 gap-2" role="radiogroup" aria-label="Ícono del negocio">
        {BUSINESS_ICONS.map(({ key, label, icon: Icon }) => (
          <button key={key} role="radio" aria-checked={icon === key} aria-label={label} onClick={() => setIcon(key)} className={`flex aspect-square items-center justify-center rounded-xl border ${icon === key ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}>
            <Icon size={20} strokeWidth={1.8} />
          </button>
        ))}
      </div>
      {business && <p className="mt-3 text-[11px] text-muted">Si cambias el nombre, las ventas y costos que ya anotaste pasan a llevar el nombre nuevo.</p>}

      <button onClick={() => void save()} disabled={!name.trim()} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Guardar
      </button>

      {business &&
        (confirmDelete ? (
          <div className="mt-3 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
            <p>¿Borrar {business.name}? Se borran sus insumos, productos y fiados. Los movimientos que ya anotaste se quedan.</p>
            <div className="mt-2 flex justify-end gap-2">
              <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
                No
              </button>
              <button
                onClick={async () => {
                  await deleteBusiness(business)
                  onClose()
                }}
                className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
              >
                Sí, borrar
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
            <Trash2 size={13} /> Borrar negocio
          </button>
        ))}
    </Sheet>
  )
}
