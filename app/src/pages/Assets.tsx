import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock, Check, CreditCard, ExternalLink, PiggyBank, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Avatar } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { ASSET_KINDS, ASSET_KIND_IDS, assetValue, estimateSale, totalAssets } from '../lib/assets'
import { debtProgress, payDebt } from '../lib/debtPay'
import { analyzeDebts, daysUntil, formatMonths, monthlySurplus, nextDueDate, planDebt, simulatePayoff } from '../lib/debts'
import { db, type Asset, type AssetKind, type Debt, type Snapshot } from '../lib/db'
import { formatCop } from '../lib/format'
import { parseNumber } from '../lib/savings'
import { summarizeMoney } from '../lib/money'
import { DEBT_KINDS, saveSnapshot } from '../lib/networth'
import { nowMs, todayIso } from '../lib/clock'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'
const dateFmt = new Intl.DateTimeFormat('es-CO', { month: 'short', year: 'numeric' })
const digits = (s: string) => Number(s.replace(/\D/g, '') || 0)

export function AssetsPage() {
  const assets = useLiveQuery(() => db.assets.toArray())
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const pockets = useLiveQuery(() => db.pockets.toArray())
  const loans = useLiveQuery(() => db.loans.toArray())
  const debts = useLiveQuery(() => db.debts.toArray())
  const txs = useLiveQuery(() => db.transactions.toArray())
  const snapshots = useLiveQuery(() => db.snapshots.orderBy('day').toArray())
  const [editing, setEditing] = useState<Asset | 'new' | null>(null)
  const [owing, setOwing] = useState<Debt | 'new' | null>(null)
  const [paying, setPaying] = useState<Debt | null>(null)

  const list = [...(assets ?? [])].sort((a, b) => assetValue(b) - assetValue(a))
  const things = totalAssets(list)
  const cash = accounts && pockets && loans ? summarizeMoney(accounts, pockets, loans).total : 0
  const owed = (debts ?? []).reduce((s, d) => s + d.owed, 0)
  const net = cash + things - owed
  const paid = list.reduce((s, a) => s + (a.boughtPrice ?? 0), 0)
  const ready = !!(assets && accounts && pockets && loans && debts)

  // Una foto por día, para ver cómo evoluciona
  useEffect(() => {
    if (ready) void saveSnapshot({ net, cash, things, debts: owed })
  }, [ready, net, cash, things, owed])

  return (
    <SubPage title="Patrimonio">
      <section className="rounded-2xl border border-line bg-surface p-4 text-center">
        <p className="text-xs text-muted">Patrimonio neto</p>
        <p className={`tabular font-display text-3xl font-bold ${net < 0 ? 'text-expense' : 'text-income'}`}>{formatCop(net)}</p>
        <dl className="tabular mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
          <div>
            <dt className="text-muted">Plata</dt>
            <dd className="font-semibold">{formatCop(cash)}</dd>
          </div>
          <div>
            <dt className="text-muted">Cosas</dt>
            <dd className="font-semibold">{formatCop(things)}</dd>
          </div>
          <div>
            <dt className="text-muted">Deudas</dt>
            <dd className="font-semibold text-expense">−{formatCop(owed)}</dd>
          </div>
        </dl>
        {paid > 0 && <p className="tabular mt-2 text-[11px] text-muted">Tus cosas te costaron {formatCop(paid)}</p>}
      </section>

      {snapshots && snapshots.length >= 2 && <History points={snapshots} />}

      <div className="flex items-center justify-between">
        <h2 className="h-mark font-display text-base font-bold">Mis cosas</h2>
        <button onClick={() => setEditing('new')} className="flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white active:scale-95">
          <Plus size={14} /> Agregar
        </button>
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Agrega tu celular, computador, consola… y mira cuánto valen si los vendes.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.map((a) => {
            const Icon = ASSET_KINDS[a.kind].icon
            const manual = a.sellValue !== undefined
            return (
              <li key={a.id}>
                <button onClick={() => setEditing(a)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevated">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-brand-soft">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{a.name}</span>
                    <span className="block text-[11px] text-muted">
                      {ASSET_KINDS[a.kind].label}
                      {a.boughtAt && ` · comprado ${dateFmt.format(a.boughtAt)}`}
                      {!manual && ' · valor aproximado'}
                    </span>
                  </span>
                  <span className="tabular text-sm font-bold">{formatCop(assetValue(a))}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-[11px] text-muted">El valor aproximado sale del precio de compra y el tiempo de uso. Para saber cuánto pagan de verdad, mira cosas iguales en MercadoLibre o Marketplace y pon tu precio.</p>

      <div className="flex items-center justify-between">
        <h2 className="h-mark font-display text-base font-bold">Mis deudas</h2>
        <button onClick={() => setOwing('new')} className="flex items-center gap-1 rounded-full bg-elevated px-3 py-1.5 text-xs font-bold active:scale-95">
          <Plus size={14} /> Deuda
        </button>
      </div>
      {(debts ?? []).length > 0 && <DebtPiggy debts={debts ?? []} />}
      {(debts ?? []).length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Si debes en una tarjeta de crédito o tienes un préstamo, agrégalo para que tu patrimonio salga real.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {(debts ?? []).map((d) => (
            <li key={d.id}>
              <button onClick={() => setOwing(d)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevated">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-expense">
                  <CreditCard size={20} strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{d.name}</span>
                  <span className="block text-[11px] text-muted">
                    {DEBT_KINDS[d.kind]}
                    {d.limit ? ` · cupo ${formatCop(d.limit)}` : ''}
                  </span>
                  {d.owed > 0 && (d.dueDay || d.installment || d.installmentsLeft) && (
                    <span className="mt-0.5 flex items-center gap-1 text-[11px] text-brand-soft">
                      <CalendarClock size={11} />
                      {d.dueDay && dueText(d.dueDay)}
                      {d.dueDay && d.installment ? ' · ' : ''}
                      {d.installment ? `cuota ${formatCop(d.installment)}` : ''}
                      {d.installmentsLeft ? ` · faltan ${d.installmentsLeft}` : ''}
                    </span>
                  )}
                </span>
                <span className="tabular text-sm font-bold text-expense">{formatCop(d.owed)}</span>
              </button>
              {(d.paid ?? 0) > 0 && <DebtBar debt={d} />}
              {d.owed > 0 && (
                <div className="px-4 pb-3">
                  <button onClick={() => setPaying(d)} className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-income/15 text-xs font-bold text-income active:scale-[0.98]">
                    <PiggyBank size={15} /> Pagar o abonar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {(debts ?? []).some((d) => d.owed > 0) && <DebtAnalysis debts={debts ?? []} surplus={txs ? monthlySurplus(txs) : 0} />}

      {paying && <PayDebtSheet debt={paying} onClose={() => setPaying(null)} />}
      {owing && <DebtSheet debt={owing === 'new' ? undefined : owing} onClose={() => setOwing(null)} />}
      {editing && <AssetSheet asset={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </SubPage>
  )
}

function AssetSheet({ asset, onClose }: { asset?: Asset; onClose: () => void }) {
  const [name, setName] = useState(asset?.name ?? '')
  const [kind, setKind] = useState<AssetKind>(asset?.kind ?? 'phone')
  const [bought, setBought] = useState(asset?.boughtPrice ? String(asset.boughtPrice) : '')
  const [date, setDate] = useState(asset?.boughtAt ? new Date(asset.boughtAt).toISOString().slice(0, 10) : '')
  const [sell, setSell] = useState(asset?.sellValue !== undefined ? String(asset.sellValue) : '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const boughtN = digits(bought)
  const sellN = digits(sell)
  const boughtAt = date ? new Date(`${date}T12:00:00`).getTime() : undefined
  const guess = estimateSale({ kind, boughtPrice: boughtN || undefined, boughtAt })
  const valid = name.trim() !== ''

  const save = async () => {
    if (!valid) return
    const data = {
      name: name.trim(),
      kind,
      boughtPrice: boughtN || undefined,
      boughtAt,
      sellValue: sell.trim() === '' ? undefined : sellN,
      valueAt: sell.trim() === '' ? undefined : asset?.sellValue === sellN ? asset.valueAt : nowMs(),
    }
    if (asset) await db.assets.update(asset.id, data)
    else await db.assets.add({ ...data, createdAt: nowMs() })
    onClose()
  }

  return (
    <Sheet title={asset ? asset.name : 'Nueva cosa'} onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="an">
        ¿Qué es?
      </label>
      <input id="an" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ej. iPhone 13, portátil Lenovo" className={input} />

      <p className="mt-3 text-xs text-muted">Tipo</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {ASSET_KIND_IDS.map((k) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${kind === k ? 'border-ink/60 bg-elevated text-ink' : 'border-line text-muted'}`}>
            {ASSET_KINDS[k].label}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted" htmlFor="ab">
            ¿Cuánto costó? (COP)
          </label>
          <input id="ab" value={boughtN ? formatCop(boughtN) : ''} onChange={(e) => setBought(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="ad">
            ¿Cuándo lo compraste?
          </label>
          <input id="ad" type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} className={input} />
        </div>
      </div>

      <label className="mt-3 block text-xs text-muted" htmlFor="as">
        ¿Por cuánto lo venderías hoy?
      </label>
      <input id="as" value={sellN ? formatCop(sellN) : ''} onChange={(e) => setSell(e.target.value.slice(0, 14))} inputMode="numeric" placeholder={guess ? formatCop(guess) : '$ 0'} className={`tabular ${input}`} />
      {guess !== null && (
        <button onClick={() => setSell(String(guess))} className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-brand-soft">
          <Sparkles size={13} /> Aproximado: {formatCop(guess)} · usar este
        </button>
      )}
      {name.trim() !== '' && (
        <a
          href={`https://listado.mercadolibre.com.co/${encodeURIComponent(`${name.trim()} usado`.replace(/\s+/g, '-'))}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-brand-soft"
        >
          <ExternalLink size={13} /> Ver precios en MercadoLibre
        </a>
      )}
      {sell.trim() === '' && <p className="mt-1 text-[11px] text-muted">Si lo dejas vacío, se usa el valor aproximado.</p>}
      {asset?.valueAt && <p className="mt-1 text-[11px] text-muted">Valor puesto en {dateFmt.format(asset.valueAt)}.</p>}

      <button onClick={() => void save()} disabled={!valid} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Guardar
      </button>
      {asset &&
        (confirmDelete ? (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
            <span className="flex-1">¿Borrar esto?</span>
            <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
              No
            </button>
            <button
              onClick={async () => {
                await db.assets.delete(asset.id)
                onClose()
              }}
              className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
            >
              Borrar
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="mt-2 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
            <Trash2 size={13} /> Borrar
          </button>
        ))}
    </Sheet>
  )
}

/** Línea simple del patrimonio neto en el tiempo (últimos 60 días con datos). */
function History({ points }: { points: Snapshot[] }) {
  const pts = points.slice(-60)
  const values = pts.map((p) => p.net)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const W = 300
  const H = 80
  const xy = (p: Snapshot, i: number) => `${(i / (pts.length - 1)) * W},${H - 6 - ((p.net - min) / span) * (H - 12)}`
  const change = pts[pts.length - 1].net - pts[0].net
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-sm font-bold">Cómo vas</h2>
        <span className={`tabular text-xs font-semibold ${change < 0 ? 'text-expense' : 'text-income'}`}>
          {change < 0 ? '−' : '+'}
          {formatCop(Math.abs(change))} desde {pts[0].day}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-20 w-full" role="img" aria-label="Evolución del patrimonio neto">
        <polyline points={pts.map(xy).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="text-brand-soft" />
      </svg>
    </section>
  )
}

function DebtSheet({ debt, onClose }: { debt?: Debt; onClose: () => void }) {
  const [name, setName] = useState(debt?.name ?? '')
  const [kind, setKind] = useState<Debt['kind']>(debt?.kind ?? 'card')
  const [owed, setOwed] = useState(debt ? String(debt.owed) : '')
  const [limit, setLimit] = useState(debt?.limit ? String(debt.limit) : '')
  const [dueDay, setDueDay] = useState(debt?.dueDay ? String(debt.dueDay) : '')
  const [fee, setFee] = useState(debt?.installment ? String(debt.installment) : '')
  const [left, setLeft] = useState(debt?.installmentsLeft ? String(debt.installmentsLeft) : '')
  const [rate, setRate] = useState(debt?.monthlyRate ? String(debt.monthlyRate) : '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const owedN = digits(owed)
  const limitN = digits(limit)
  const dayN = Number(dueDay)
  const feeN = digits(fee)
  const leftN = Number(left)
  const rateN = parseNumber(rate)
  const dayOk = dueDay === '' || (Number.isInteger(dayN) && dayN >= 1 && dayN <= 31)
  const leftOk = left === '' || (Number.isInteger(leftN) && leftN >= 1 && leftN <= 600)
  const rateOk = rate.trim() === '' || (rateN !== null && rateN >= 0 && rateN <= 20)
  const valid = name.trim() !== '' && dayOk && leftOk && rateOk

  const save = async () => {
    if (!valid) return
    const data = {
      name: name.trim(),
      kind,
      owed: owedN,
      limit: kind === 'card' && limitN ? limitN : undefined,
      dueDay: dueDay === '' ? undefined : dayN,
      installment: feeN || undefined,
      installmentsLeft: left === '' ? undefined : leftN,
      monthlyRate: rate.trim() === '' || !rateN ? undefined : rateN,
    }
    if (debt) await db.debts.update(debt.id, data)
    else await db.debts.add({ ...data, createdAt: nowMs() })
    onClose()
  }

  return (
    <Sheet title={debt ? debt.name : 'Nueva deuda'} onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="dn">
        ¿Con quién o dónde?
      </label>
      <input id="dn" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ej. Tarjeta Nu, crédito del celular" className={input} />
      <p className="mt-3 text-xs text-muted">Tipo</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {(Object.keys(DEBT_KINDS) as Debt['kind'][]).map((k) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${kind === k ? 'border-ink/60 bg-elevated text-ink' : 'border-line text-muted'}`}>
            {DEBT_KINDS[k]}
          </button>
        ))}
      </div>
      <label className="mt-3 block text-xs text-muted" htmlFor="do">
        ¿Cuánto debes hoy? (COP)
      </label>
      <input id="do" value={owedN ? formatCop(owedN) : ''} onChange={(e) => setOwed(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
      {kind === 'card' && (
        <>
          <label className="mt-3 block text-xs text-muted" htmlFor="dl">
            Cupo total (opcional)
          </label>
          <input id="dl" value={limitN ? formatCop(limitN) : ''} onChange={(e) => setLimit(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
        </>
      )}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted" htmlFor="dd">
            Día de pago (1–31)
          </label>
          <input id="dd" value={dueDay} onChange={(e) => setDueDay(e.target.value.replace(/\D/g, '').slice(0, 2))} inputMode="numeric" placeholder="Ej. 15" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="df">
            Cuota mensual (COP)
          </label>
          <input id="df" value={feeN ? formatCop(feeN) : ''} onChange={(e) => setFee(e.target.value.slice(0, 12))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="dc">
            Cuotas que faltan
          </label>
          <input id="dc" value={left} onChange={(e) => setLeft(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" placeholder="Ej. 12" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="dr">
            Interés mensual % (opcional)
          </label>
          <input id="dr" value={rate} onChange={(e) => setRate(e.target.value.slice(0, 5))} inputMode="decimal" placeholder="Ej. 2,1" className={`tabular ${input}`} />
        </div>
      </div>
      {!(dayOk && leftOk && rateOk) && <p className="mt-1 text-[11px] text-warn">Revisa el día (1–31), las cuotas y el interés.</p>}
      <p className="mt-2 text-[11px] text-muted">Con el día de pago te aviso antes de que venza. Cuando pagues, baja el valor y las cuotas que faltan.</p>
      <button onClick={() => void save()} disabled={!valid} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Guardar
      </button>
      {debt &&
        (confirmDelete ? (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
            <span className="flex-1">¿Borrar esta deuda?</span>
            <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
              No
            </button>
            <button
              onClick={async () => {
                await db.debts.delete(debt.id)
                onClose()
              }}
              className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
            >
              Borrar
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="mt-2 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
            <Trash2 size={13} /> Borrar deuda
          </button>
        ))}
    </Sheet>
  )
}

const dueFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
const endFmt = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' })

/** "paga el 15 (en 3 días)" */
function dueText(day: number) {
  const next = nextDueDate(day)
  const n = daysUntil(next)
  return `paga ${n === 0 ? 'hoy' : n === 1 ? 'mañana' : `el ${dueFmt.format(next)} (en ${n} días)`}`
}

/** Cuándo terminas de pagar cada deuda y cuánto cambia si abonas un extra cada mes. */
function DebtAnalysis({ debts, surplus }: { debts: Debt[]; surplus: number }) {
  const [extraText, setExtraText] = useState('')
  const open = debts.filter((d) => d.owed > 0)
  const extra = extraText === '' ? surplus : digits(extraText)
  const sim = simulatePayoff(open, 0)
  const all = analyzeDebts(open, extra)
  const lastEnd = all.baseMonths !== null ? nowMs() + all.baseMonths * 30.4 * 86_400_000 : null

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <h2 className="h-mark font-display text-base font-bold">Análisis de tus deudas</h2>

      <ul className="space-y-2">
        {open.map((d) => {
          const plan = planDebt(d, sim)
          return (
            <li key={d.id} className="rounded-xl bg-elevated p-3 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{d.name}</span>
                <span className="tabular shrink-0 text-xs text-muted">{formatCop(d.owed)}</span>
              </div>
              {plan.months !== null ? (
                <p className="mt-1 text-xs">
                  {plan.months === 1 ? 'Falta 1 cuota' : `Faltan ${plan.months} cuotas`} · terminas en <b>{formatMonths(plan.months)}</b>
                  {plan.endsAt ? ` (${endFmt.format(plan.endsAt)})` : ''}
                  {plan.interest ? <span className="tabular text-muted"> · intereses aprox. {formatCop(plan.interest)}</span> : null}
                </p>
              ) : plan.reason === 'never' ? (
                <p className="mt-1 text-xs text-warn">Con esa cuota no alcanzas a bajar la deuda (los intereses la superan). Sube la cuota.</p>
              ) : (
                <p className="mt-1 text-xs text-muted">Pon la cuota mensual (y si puedes las cuotas que faltan) para calcular cuándo terminas.</p>
              )}
            </li>
          )
        })}
      </ul>

      {all.monthlyTotal > 0 && (
        <p className="tabular text-sm">
          Pagas <b>{formatCop(all.monthlyTotal)}</b> al mes en cuotas.
          {all.baseMonths !== null && lastEnd !== null && (
            <>
              {' '}
              Quedas libre en <b>{formatMonths(all.baseMonths)}</b> ({endFmt.format(lastEnd)}).
            </>
          )}
        </p>
      )}
      {all.missing > 0 && <p className="text-[11px] text-muted">{all.missing === 1 ? 'Una deuda' : `${all.missing} deudas`} sin cuota no entra al cálculo.</p>}

      {all.monthlyTotal > 0 && (
        <div className="rounded-xl border border-line p-3">
          <label className="text-xs text-muted" htmlFor="dx">
            ¿Cuánto podrías abonar de más cada mes?
          </label>
          <input id="dx" value={extra ? formatCop(extra) : ''} onChange={(e) => setExtraText(e.target.value.slice(0, 12) || '0')} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
          <p className="mt-1 text-[11px] text-muted">
            {surplus > 0 ? `Te sobran en promedio ${formatCop(surplus)} al mes (ingresos − gastos, últimos 3 meses). Si ya anotas las cuotas como gasto, ese dato ya las descuenta.` : 'En los últimos 3 meses no te sobró plata en promedio. Escribe lo que crees poder abonar.'}
          </p>
          {extra > 0 && all.extraMonths !== null && all.baseMonths !== null && (
            <p className="mt-2 text-sm">
              Con ese extra (y lo que va liberando cada deuda pagada, que sigue yendo a las otras, primero a la de más interés) terminas en <b>{formatMonths(all.extraMonths)}</b>
              {all.saved ? (
                <>
                  , <b className="text-income">{formatMonths(all.saved)} antes</b>.
                </>
              ) : (
                '.'
              )}
            </p>
          )}
        </div>
      )}
      <p className="text-[11px] text-muted">Cálculo aproximado con lo que escribiste; no incluye cobros extra del banco.</p>
    </section>
  )
}

/** El cerdito de las deudas: cuanto más pagas, más avanza la barra. */
function DebtPiggy({ debts }: { debts: Debt[] }) {
  const { paid, owed, ratio } = debtProgress(debts)
  const pct = Math.round(ratio * 100)
  const msg = owed === 0 ? '¡Sin deudas! Tu cerdito está feliz.' : paid === 0 ? 'Cada pago que hagas va adelgazando tu deuda.' : pct >= 50 ? '¡Ya pasaste la mitad! Sigue así.' : 'Vas bien: cada abono cuenta.'
  return (
    <section className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5" aria-label="Cerdito de deudas">
      <Avatar name="cerdito-meta" size={56} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{msg}</p>
        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Porcentaje pagado de tus deudas">
          <div className="h-full rounded-full bg-income transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <p className="tabular mt-1 text-[11px] text-muted">
          Pagado {formatCop(paid)} · te falta {formatCop(owed)} ({pct} %)
        </p>
      </div>
    </section>
  )
}

/** Barrita de avance de una sola deuda (solo si ya se abonó algo). */
function DebtBar({ debt }: { debt: Debt }) {
  const { ratio, paid } = debtProgress([debt])
  return (
    <div className="px-4 pb-2">
      <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
        <div className="h-full rounded-full bg-income" style={{ width: `${Math.round(ratio * 100)}%` }} />
      </div>
      <p className="tabular mt-0.5 text-[10px] text-muted">Ya pagaste {formatCop(paid)}</p>
    </div>
  )
}

/** Pagar o abonar una deuda desde una de tus cuentas. */
function PayDebtSheet({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const usable = (accounts ?? []).filter((a) => a.currency === 'COP')
  const [accountId, setAccountId] = useState<number | null>(null)
  const [text, setText] = useState(debt.installment ? String(Math.min(debt.installment, debt.owed)) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<number | null>(null)
  const amount = Math.min(digits(text), debt.owed)
  const account = usable.find((a) => a.id === (accountId ?? usable[0]?.id))
  const short = !!account && account.balance * account.rateToCop < amount
  const quick = [debt.installment ? { label: 'Cuota', value: Math.min(debt.installment, debt.owed) } : null, { label: 'Todo', value: debt.owed }].filter((q): q is { label: string; value: number } => !!q)

  const pay = async () => {
    if (!account || amount <= 0 || busy) return
    setBusy(true)
    setError('')
    try {
      setDone(await payDebt(debt.id, amount, account.id))
    } catch {
      setError('No se pudo guardar el pago. Intenta de nuevo.')
      setBusy(false)
    }
  }

  if (done !== null) {
    const left = debt.owed - done
    return (
      <Sheet title="¡Pago anotado!" onClose={onClose}>
        <div className="flex flex-col items-center gap-2 py-2 text-center">
          <Avatar name="cerdito-meta" size={72} />
          <p className="text-sm font-semibold">{left <= 0 ? `¡Saldaste ${debt.name}!` : `Pagaste ${formatCop(done)} a ${debt.name}`}</p>
          {left > 0 && <p className="text-xs text-muted">Te quedan {formatCop(left)}.</p>}
        </div>
        <button onClick={onClose} className="mt-3 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white">
          Listo
        </button>
      </Sheet>
    )
  }

  return (
    <Sheet title={`Pagar ${debt.name}`} onClose={onClose}>
      <p className="text-xs text-muted">Debes {formatCop(debt.owed)}. Lo que pagues baja de la cuenta que elijas y reduce la deuda.</p>
      <label className="mt-3 block text-xs text-muted" htmlFor="pa">
        ¿Cuánto pagas? (COP)
      </label>
      <input id="pa" value={amount ? formatCop(amount) : ''} onChange={(e) => setText(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
      <div className="mt-2 flex gap-2">
        {quick.map((q) => (
          <button key={q.label} onClick={() => setText(String(q.value))} className="min-h-11 rounded-full border border-line px-3.5 text-xs font-medium">
            {q.label} {formatCop(q.value)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Pagar desde</p>
      <div className="mt-1.5 flex flex-wrap gap-2" aria-label="Cuenta">
        {usable.map((a) => (
          <button key={a.id} onClick={() => setAccountId(a.id)} aria-pressed={a.id === account?.id} className={`flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium ${a.id === account?.id ? 'border-ink/60 bg-elevated text-ink' : 'border-line text-muted'}`}>
            {a.id === account?.id && <Check size={12} />}
            {a.name}
          </button>
        ))}
      </div>
      {short && <p className="mt-2 text-[11px] text-warn">Esa cuenta no tiene tanto saldo: quedaría en negativo.</p>}
      <p className="mt-2 text-[11px] text-muted">No cuenta como un gasto nuevo: el gasto ya se anotó cuando compraste o recibiste la plata. Queda anotado en Movimientos.</p>
      {error && <p className="mt-2 text-xs text-expense">{error}</p>}
      <button onClick={() => void pay()} disabled={!account || amount <= 0 || busy} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Pagar {amount ? formatCop(amount) : ''}
      </button>
    </Sheet>
  )
}
