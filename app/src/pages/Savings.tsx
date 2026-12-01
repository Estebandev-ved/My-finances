import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatedList } from '../components/AnimatedList'
import { ArrowLeftRight, HandCoins, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { AddAccountSheet, DeleteAccount, OwnerPicker, TransferSheet } from '../components/AccountSheets'
import { Avatar, SpeechBubble } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { defaultAccountFor, isCrypto, kindIcon, kindLabel } from '../lib/accounts'
import { db, toCop, type Account, type Debt, type Loan } from '../lib/db'
import { formatCop } from '../lib/format'
import { ownerOf, summarizeMoney, type MoneySummary, type Owner } from '../lib/money'
import { accruedInterest, addLoan, closeLoan, collectInterest, parseNumber, payLoan, project, removeLoan, restoreLoan } from '../lib/savings'
import { useFeatures } from '../lib/features'
import { DEFAULT_CATEGORIES } from '../lib/categories'
import { addTx } from '../lib/transactions'
import { useFx } from '../lib/rates'
import { Money } from '../components/Money'
import { useNow } from '../lib/clock'
import { offerUndo } from '../lib/undo'

const DAY = 86_400_000

const formatNative = (a: Account) => (a.currency === 'USDT' ? `${a.balance.toLocaleString('es-CO', { maximumFractionDigits: 2 })} USDT` : formatCop(a.balance))

function dueLabel(loan: Loan, now: number) {
  const days = Math.ceil((loan.nextDue - now) / DAY)
  if (days < 0) return { text: `Vencido hace ${-days} d`, late: true }
  if (days === 0) return { text: 'Cobro hoy', late: false }
  return { text: `Cobro en ${days} d`, late: false }
}

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'

export function Savings() {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const loans = useLiveQuery(() => db.loans.toArray())
  const cards = useLiveQuery(() => db.debts.filter((d) => d.kind === 'card').toArray())
  const pockets = useLiveQuery(() => db.pockets.toArray())
  const [moving, setMoving] = useState(false)
  const [editing, setEditing] = useState<Account | null>(null)
  const [openLoan, setOpenLoan] = useState<Loan | null>(null)
  const [newLoan, setNewLoan] = useState(false)
  const [adding, setAdding] = useState(false)
  const [horizon, setHorizon] = useState<6 | 12 | 24>(12)
  const { on: feat } = useFeatures()

  const clock = useNow()
  const data = useMemo(() => {
    if (!accounts || !loans) return null
    const now = clock
    const inAccounts = accounts.reduce((s, a) => s + toCop(a), 0)
    const lent = loans.reduce((s, l) => s + l.amount, 0)
    const pending = loans.reduce((s, l) => s + accruedInterest(l, now), 0)
    const monthly = loans.reduce((s, l) => s + l.amount * l.monthlyRate, 0)
    const next = [...loans].sort((a, z) => a.nextDue - z.nextDue)[0]
    return { now, inAccounts, lent, pending, monthly, next, total: inAccounts + lent }
  }, [accounts, loans, clock])

  const money = useMemo(() => (accounts && loans && pockets ? summarizeMoney(accounts, pockets, loans) : null), [accounts, loans, pockets])
  const series = useMemo(() => (accounts && loans ? project(accounts, loans, horizon) : []), [accounts, loans, horizon])
  const last = series[series.length - 1]

  return (
    <div className="space-y-5">
      <header className="rise flex items-center gap-3">
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold">Ahorro e inversiones</h1>
          <p className="text-xs text-muted">Tus cuentas y la plata que prestaste</p>
        </div>
        <Avatar name="don-preston" size={44} />
      </header>

      {!data || !accounts || !loans ? (
        <div className="space-y-3">
          <div className="skeleton h-36" />
          <div className="skeleton h-40" />
        </div>
      ) : (
        <>
          <section className="hero-card rise rounded-3xl border border-brand/25 p-5">
            <p className="text-xs font-medium tracking-wider text-muted">TOTAL AHORRADO Y PRESTADO</p>
            <p className="tabular mt-2 font-display text-[34px] font-bold leading-none tracking-tight"><Money value={data?.total ?? 0} /></p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] text-muted">
              <div>
                En cuentas
                <p className="tabular mt-0.5 text-sm font-semibold text-ink">{formatCop(data.inAccounts)}</p>
              </div>
              <div>
                Prestado
                <p className="tabular mt-0.5 text-sm font-semibold text-ink">{formatCop(data.lent)}</p>
              </div>
              <div>
                Rinde por cobrar
                <p className="tabular mt-0.5 text-sm font-semibold text-income">{formatCop(data.pending)}</p>
              </div>
            </div>
          </section>

          <section className="rise space-y-2" aria-label="Cuentas">
            <div className="flex items-center justify-between">
              <h2 className="h-mark font-display text-base font-bold">Mis cuentas</h2>
              <div className="flex gap-2">
                {accounts.length > 1 && (
                  <button onClick={() => setMoving(true)} className="flex items-center gap-1 rounded-full bg-elevated px-3 py-1.5 text-xs font-bold active:scale-95">
                    <ArrowLeftRight size={14} /> Mover plata
                  </button>
                )}
                <button onClick={() => setAdding(true)} className="flex items-center gap-1 rounded-full bg-elevated px-3 py-1.5 text-xs font-bold active:scale-95">
                  <Plus size={14} /> Cuenta
                </button>
              </div>
            </div>
            <AnimatedList as="div" className="space-y-2">
            {accounts.filter((a) => feat.investing || !isCrypto(a) || a.balance !== 0).map((a) => {
              const Icon = kindIcon(a)
              return (
                <button key={a.id} onClick={() => setEditing(a)} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left active:bg-elevated">
                  <span className="flex size-11 items-center justify-center rounded-full bg-elevated text-brand-soft">
                    <Icon size={22} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-semibold">
                      {a.name}
                      {ownerOf(a) === 'business' && <span className="rounded-full bg-warn/15 px-2 py-0.5 text-[10px] font-bold text-warn">Negocio</span>}
                    </span>
                    <span className="block text-[11px] text-muted">
                      {a.currency === 'USDT' ? `≈ ${formatCop(toCop(a))} · 1 USDT = ${formatCop(a.rateToCop)}` : a.kind === 'cash' ? 'Disponible al instante' : kindLabel(a)}
                      {' · '}
                      {a.yieldEA ? <span className="text-income">{a.yieldEA}% anual</span> : 'sin tasa'}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="tabular block font-display text-base font-bold">{formatNative(a)}</span>
                    {(money?.perAccount.get(a.id)?.reserved ?? 0) > 0 && <span className="tabular block text-[11px] text-muted">libre {formatCop(money?.perAccount.get(a.id)?.free ?? 0)}</span>}
                  </span>
                </button>
              )
            })}
            </AnimatedList>
            <p className="px-1 text-[11px] text-muted">Toca una cuenta para actualizar su saldo, su nombre o su tasa. Los bancos y billeteras no se conectan solos: ajusta el saldo tú.</p>
          </section>

          {feat.loans && (
<section className="rise space-y-3" aria-label="Plata prestada">
            <div className="flex items-center justify-between">
              <h2 className="h-mark font-display text-base font-bold">Plata prestada</h2>
              <button onClick={() => setNewLoan(true)} className="flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white active:scale-95">
                <Plus size={14} /> Prestar
              </button>
            </div>

            <SpeechBubble name="don-preston">
              {loans.length === 0 ? (
                <>¿Nadie te debe? Presta con cabeza y anota todo aquí.</>
              ) : (
                <>
                  Tus préstamos te rinden <b className="tabular text-income">{formatCop(data.monthly)}</b> al mes.
                  {data.next && (
                    <>
                      {' '}
                      Lo próximo: <b>{data.next.person}</b>, {dueLabel(data.next, data.now).text.toLowerCase()}.
                    </>
                  )}
                </>
              )}
            </SpeechBubble>

            {loans.length > 0 && (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {[...loans]
                  .sort((a, z) => a.nextDue - z.nextDue)
                  .map((l) => {
                    const due = dueLabel(l, data.now)
                    return (
                      <li key={l.id}>
                        <button onClick={() => setOpenLoan(l)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevated">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-elevated text-brand-soft">
                            <HandCoins size={18} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">
                              {l.person} <span className="text-muted">· {l.concept}</span>
                            </span>
                            <span className="block text-[11px] text-muted">
                              {(l.monthlyRate * 100).toFixed(1).replace('.0', '')}% al mes · ganado <span className="tabular text-income">{formatCop(accruedInterest(l, data.now))}</span> ·{' '}
                              <span className={due.late ? 'text-expense' : ''}>{due.text}</span>
                            </span>
                          </span>
                          <span className="tabular text-sm font-semibold">{formatCop(l.amount)}</span>
                        </button>
                      </li>
                    )
                  })}
              </ul>
            )}
          </section>
)}

          {(feat.loans || feat.investing) && (
<section className="rise rounded-3xl border border-line bg-surface p-4" aria-label="Proyección">
            <div className="flex items-center justify-between">
              <h2 className="h-mark font-display text-base font-bold">Proyección</h2>
              <div className="flex gap-1.5">
                {([6, 12, 24] as const).map((h) => (
                  <button key={h} onClick={() => setHorizon(h)} aria-pressed={horizon === h} className={`rounded-full border px-3 py-1 text-xs font-medium ${horizon === h ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line text-muted'}`}>
                    {h}M
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-3 text-xs text-muted">En {horizon} meses tendrías</p>
            <p className="tabular font-display text-2xl font-bold">{last ? formatCop(last.total) : '—'}</p>
            <p className="tabular text-sm font-semibold text-income">{last ? `+${formatCop(last.gain)} de rendimiento` : ''}</p>

            <div className="mt-3 h-36" role="img" aria-label="Proyección del total a futuro">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="proj" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-brand-soft)" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="var(--color-brand-soft)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" axisLine={false} tickLine={false} interval={horizon === 24 ? 5 : horizon === 12 ? 2 : 0} tickFormatter={(m: number) => (m === 0 ? 'Hoy' : `${m}m`)} tick={{ fill: '#9a9aa5', fontSize: 10 }} />
                  <YAxis hide domain={['dataMin', 'dataMax']} />
                  <Area type="monotone" dataKey="total" stroke="var(--color-brand-soft)" strokeWidth={2} fill="url(#proj)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-muted">
              Estimación con tus tasas actuales y sin nuevos aportes: las cuentas con tasa rinden compuesto y los préstamos, interés simple mensual. No incluye cambios del dólar ni que alguien te falle un pago. Es un cálculo con tus números, no una recomendación de inversión.
            </p>
          </section>
)}
        </>
      )}

      {editing && <AccountSheet account={editing} money={money} onClose={() => setEditing(null)} />}
      {adding && <AddAccountSheet onClose={() => setAdding(false)} />}
      {moving && accounts && <TransferSheet accounts={accounts} onClose={() => setMoving(false)} />}
      {openLoan && accounts && <LoanSheet loan={openLoan} accounts={accounts} onClose={() => setOpenLoan(null)} />}
      {newLoan && accounts && <NewLoanSheet accounts={accounts} cards={cards ?? []} onClose={() => setNewLoan(false)} />}
    </div>
  )
}

const INCOME_OPTIONS: (string | null)[] = DEFAULT_CATEGORIES.income.filter((c) => c !== 'Rendimiento')

function AccountSheet({ account, money, onClose }: { account: Account; money: MoneySummary | null; onClose: () => void }) {
  const fx = useFx()
  const [name, setName] = useState(account.name)
  const [balance, setBalance] = useState(String(account.balance))
  const [rate, setRate] = useState(account.yieldEA !== undefined ? String(account.yieldEA) : '')
  const [fxText, setFxText] = useState(String(account.rateToCop))
  const [owner, setOwner] = useState<Owner>(ownerOf(account))
  const mine = money?.perAccount.get(account.id)
  const bal = parseNumber(balance)
  const yieldEA = rate.trim() === '' ? undefined : parseNumber(rate)
  const fxValue = parseNumber(fxText)
  const valid = bal !== null && yieldEA !== null && (account.currency === 'COP' || (fxValue !== null && fxValue > 0))
  const [incomeKind, setIncomeKind] = useState<string | null>(null)
  const raised = bal !== null && bal - account.balance > 1e-9

  const save = async () => {
    if (!valid || bal === null || yieldEA === null) return
    // Si cambiaste el saldo a mano, queda constancia en Movimientos (no cuenta como ingreso ni gasto)
    const diff = bal - account.balance
    const delta = Math.round(Math.abs(diff) * account.rateToCop)
    if (diff > 0 && incomeKind && delta > 0) {
      // Plata que sí entró: se anota como ingreso (así cuenta en el mes) y el movimiento sube el saldo solo
      await addTx({ type: 'income', amount: delta, category: incomeKind, accountId: account.id, date: Date.now(), note: 'Ajuste de saldo' })
      await db.accounts.update(account.id, { name: name.trim() || account.name, owner, yieldEA, ...(account.currency === 'USDT' && fxValue ? { rateToCop: fxValue } : {}) })
      onClose()
      return
    }
    if (Math.abs(diff) > 1e-9) {
      if (delta > 0) await db.trail.add({ date: Date.now(), kind: diff > 0 ? 'adjust-up' : 'adjust-down', person: account.name, amount: delta, accountId: account.id, note: `Saldo de ${formatNative(account)} a ${formatNative({ ...account, balance: bal })}` })
    }
    await db.accounts.update(account.id, {
      name: name.trim() || account.name,
      balance: bal,
      owner,
      yieldEA,
      ...(account.currency === 'USDT' && fxValue ? { rateToCop: fxValue } : {}),
    })
    onClose()
  }

  return (
    <Sheet title={account.name} onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="nombre">
        Nombre
      </label>
      <input id="nombre" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} className={input} />

      <OwnerPicker value={owner} onChange={setOwner} />

      <label className="mt-3 block text-xs text-muted" htmlFor="saldo">
        Saldo actual ({account.currency})
      </label>
      <input id="saldo" value={balance} onChange={(e) => setBalance(e.target.value)} inputMode="decimal" className={`tabular ${input}`} />

      {account.currency === 'USDT' && (
        <>
          <label className="mt-3 block text-xs text-muted" htmlFor="fx">
            1 USDT = ¿cuántos pesos?
          </label>
          <input id="fx" value={fxText} onChange={(e) => setFxText(e.target.value)} inputMode="decimal" className={`tabular ${input}`} />
          <p className="mt-1 text-[11px] text-muted">{fx.auto ? 'Ahora se actualiza solo con el precio en vivo. Si lo cambias aquí, apaga "Actualizar automáticamente" en Ajustes o volverá al precio del mercado.' : 'La actualización automática está apagada: este valor lo pones tú.'}</p>
        </>
      )}

      {account.kind !== 'cash' && (
        <>
          <label className="mt-3 block text-xs text-muted" htmlFor="tasa">
            Tasa de rendimiento anual en % (opcional)
          </label>
          <input id="tasa" value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" placeholder="Ej. 10" className={`tabular ${input}`} />
          <p className="mt-1 text-[11px] text-muted">Mírala en tu app de {account.name}. Se usa para la proyección.</p>
        </>
      )}

      {mine && mine.reserved > 0 && (
        <p className="tabular mt-3 rounded-xl bg-elevated p-3 text-xs text-muted">
          Apartado en bolsillos: <b className="text-ink">{formatCop(mine.reserved)}</b> · Libre: <b className={mine.free < 0 ? 'text-expense' : 'text-income'}>{formatCop(mine.free)}</b>
        </p>
      )}

      {raised && (
        <div className="mt-3 rounded-xl bg-elevated p-3">
          <p className="text-xs text-ink">¿Esa plata te entró (mesada, sueldo…)? Si sí, anótala como ingreso para que cuente en tus ingresos del mes.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...INCOME_OPTIONS, null].map((k) => (
              <button key={k ?? 'no'} type="button" onClick={() => setIncomeKind(k)} aria-pressed={incomeKind === k} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${incomeKind === k ? 'border-ink/60 bg-surface text-ink' : 'border-line text-muted'}`}>
                {k ?? 'No, solo cuadrar'}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 text-[11px] text-muted">Cambiar el saldo aquí lo corrige directamente. Si solo cuadras con tu app real, no cuenta como ingreso ni gasto.</p>
      <button onClick={() => void save()} disabled={!valid} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Guardar
      </button>
      <DeleteAccount account={account} onClose={onClose} />
    </Sheet>
  )
}

function AccountChips({ accounts, value, onChange, none }: { accounts: Account[]; value: number | 'none'; onChange: (v: number | 'none') => void; none?: string }) {
  const chip = (on: boolean) => `rounded-full border px-3.5 py-1.5 text-xs font-medium ${on ? 'border-ink/60 bg-elevated text-ink' : 'border-line bg-surface text-muted'}`
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {accounts.map((a) => (
        <button key={a.id} onClick={() => onChange(a.id)} aria-pressed={value === a.id} className={chip(value === a.id)}>
          {a.name}
        </button>
      ))}
      {none && (
        <button onClick={() => onChange('none')} aria-pressed={value === 'none'} className={chip(value === 'none')}>
          {none}
        </button>
      )}
    </div>
  )
}

function NewLoanSheet({ accounts, cards, onClose }: { accounts: Account[]; cards: Debt[]; onClose: () => void }) {
  const [person, setPerson] = useState('')
  const [concept, setConcept] = useState('')
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('5')
  const [from, setFrom] = useState<number | 'none'>(accounts.find((a) => a.kind === 'cash')?.id ?? accounts[0]?.id ?? 'none')
  // Plata prestada con tarjeta de crédito: id de la tarjeta (en vez de una cuenta)
  const [cardId, setCardId] = useState<number | null>(null)
  const card = cards.find((c) => c.id === cardId)
  const amountN = Number(amount.replace(/\D/g, '') || 0)
  const rateN = parseNumber(rate)
  const valid = person.trim() !== '' && amountN > 0 && rateN !== null && rateN <= 100
  const overLimit = !!card?.limit && card.owed + amountN > card.limit

  const pick = (account: number | 'none') => {
    setCardId(null)
    setFrom(account)
  }
  const pickCard = (id: number) => {
    setCardId(id)
    if (rate === '5') setRate('0')
  }

  const save = async () => {
    if (!valid || rateN === null) return
    await addLoan({ person: person.trim(), concept: concept.trim() || 'Préstamo', amount: amountN, monthlyRate: rateN / 100 }, card ? null : from === 'none' ? null : from, card?.id)
    onClose()
  }

  return (
    <Sheet title="Nuevo préstamo" onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="lp">
        ¿A quién le prestas?
      </label>
      <input id="lp" value={person} onChange={(e) => setPerson(e.target.value)} maxLength={30} placeholder="Nombre" className={input} />
      <label className="mt-3 block text-xs text-muted" htmlFor="lc">
        ¿Para qué? (opcional)
      </label>
      <input id="lc" value={concept} onChange={(e) => setConcept(e.target.value)} maxLength={40} placeholder="Ej. Proyecto de la U" className={input} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted" htmlFor="la">
            Monto (COP)
          </label>
          <input id="la" value={amountN ? formatCop(amountN) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="lr">
            Interés al mes (%)
          </label>
          <input id="lr" value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" className={`tabular ${input}`} />
        </div>
      </div>
      <p className="mt-4 text-xs text-muted">¿De qué cuenta salió la plata?</p>
      <AccountChips accounts={accounts} value={cardId === null ? from : -1} onChange={pick} none="Ya la había descontado" />
      {cards.length > 0 && (
        <>
          <p className="mt-3 text-xs text-muted">¿O prestaste tu tarjeta de crédito para que pagara?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {cards.map((c) => (
              <button key={c.id} onClick={() => pickCard(c.id)} aria-pressed={cardId === c.id} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${cardId === c.id ? 'border-ink/60 bg-elevated text-ink' : 'border-line bg-surface text-muted'}`}>
                Tarjeta {c.name}
              </button>
            ))}
          </div>
        </>
      )}
      {card && (
        <p className="mt-2 text-[11px] text-muted">
          Esto suma {formatCop(amountN)} a lo que debes en {card.name} y queda como plata que te deben, no como gasto tuyo. Cuando te la devuelvan, anótalo en el préstamo y luego paga la tarjeta.
          {overLimit && <span className="mt-1 block text-warn">Con esto te pasarías del cupo ({formatCop(card.limit ?? 0)}).</span>}
        </p>
      )}
      <button onClick={() => void save()} disabled={!valid} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Anotar préstamo
      </button>
    </Sheet>
  )
}

function LoanSheet({ loan, accounts, onClose }: { loan: Loan; accounts: Account[]; onClose: () => void }) {
  const [to, setTo] = useState<number | 'none'>(defaultAccountFor(accounts, 'income')?.id ?? 'none')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const interest = accruedInterest(loan)
  const accountId = to === 'none' ? null : to
  const [digits, setDigits] = useState('')
  const partial = Math.min(Number(digits || 0), loan.amount)

  return (
    <Sheet title={`Préstamo a ${loan.person}`} onClose={onClose}>
      <p className="text-xs text-muted">{loan.concept}</p>
      <div className="mt-1 flex items-end justify-between">
        <p className="tabular font-display text-3xl font-bold">{formatCop(loan.amount)}</p>
        <p className="text-right text-xs text-muted">
          {(loan.monthlyRate * 100).toFixed(1).replace('.0', '')}% al mes
          <span className="tabular block text-sm font-semibold text-income">+{formatCop(interest)} ganado</span>
        </p>
      </div>

      <p className="mt-4 text-xs text-muted">¿A qué cuenta te llegó la plata?</p>
      <AccountChips accounts={accounts} value={to} onChange={setTo} />

      <div className="mt-5 grid gap-2">
        <button
          onClick={async () => {
            if (accountId === null) return
            await collectInterest(loan, accountId)
            onClose()
          }}
          disabled={interest <= 0 || accountId === null}
          className="rounded-2xl bg-income py-3 font-display font-bold text-bg disabled:bg-elevated disabled:text-muted"
        >
          Cobrar rendimiento ({formatCop(interest)})
        </button>
        <button
          onClick={async () => {
            if (accountId === null) return
            await closeLoan(loan, accountId)
            onClose()
          }}
          className="rounded-2xl bg-elevated py-3 text-sm font-semibold"
        >
          Me pagaron todo: {formatCop(loan.amount + interest)}
        </button>
      </div>

      <label className="mt-4 block text-xs text-muted" htmlFor="loan-pay">
        ¿Te abonaron una parte del capital?
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id="loan-pay"
          value={digits ? formatCop(partial) : ''}
          onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
          inputMode="numeric"
          placeholder="$ 0"
          className="tabular min-w-0 flex-1 rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand"
        />
        <button
          disabled={accountId === null || partial <= 0 || partial >= loan.amount}
          onClick={async () => {
            if (accountId === null) return
            await payLoan(loan, partial, accountId)
            onClose()
          }}
          className="rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:bg-elevated disabled:text-muted"
        >
          Anotar abono
        </button>
      </div>
      <p className="mt-2 text-[11px] text-muted">El rendimiento cuenta como ingreso. El capital que te devuelven vuelve a tu cuenta sin contarse como ingreso.</p>

      {confirmDelete ? (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
          <span className="flex-1">¿Borrar sin mover plata?</span>
          <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
            No
          </button>
          <button
            onClick={async () => {
              const trailId = await removeLoan(loan)
              offerUndo(`Préstamo a ${loan.person} borrado`, () => restoreLoan(loan, trailId))
              onClose()
            }}
            className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
          >
            Borrar
          </button>
        </div>
      ) : (
        <button onClick={() => setConfirmDelete(true)} className="mt-3 w-full py-2 text-xs text-muted">
          Borrar préstamo (lo anoté por error)
        </button>
      )}
    </Sheet>
  )
}
