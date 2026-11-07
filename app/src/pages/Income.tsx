import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock, PiggyBank, Settings2, TrendingUp, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { Helpful } from '../components/Helpful'
import { IncomeSetup } from '../components/IncomeSetup'
import { LoadingScene } from '../components/LoadingScene'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { CYCLES, INCOME_KINDS, cycleOf, isFlexible, recentCycles, saveIncome, splitAmounts, stability, useIncome, type IncomeProfile } from '../lib/income'
import { addPocket, movePocketMoney } from '../lib/pockets'
import { nowMs, useNow } from '../lib/clock'

const DAY = 86_400_000
const tooltipStyle = { background: 'var(--color-elevated)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 12 }

/** Mi ingreso: cómo te entra la plata, qué tan parejo es y cómo repartirlo. */
export function IncomePage() {
  const profile = useIncome()
  const txs = useLiveQuery(() => db.transactions.toArray())
  const businesses = useLiveQuery(() => db.businesses.toArray())
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<IncomeProfile>(profile)
  const [base, setBase] = useState<'last' | 'typical' | 'safe'>('last')
  const [done, setDone] = useState('')

  const clock = useNow()
  const data = useMemo(() => {
    if (!txs || !businesses) return null
    const now = clock
    const cycle = cycleOf(profile, now)
    const cycles = recentCycles(txs, profile, 6, now)
    const stab = stability(cycles)
    const last = [...txs].filter((t) => t.type !== 'expense' && t.date <= now).sort((a, z) => z.date - a.date)[0]
    // De dónde vino la plata en los últimos 90 días
    const from = now - 90 * DAY
    const by = new Map<string, number>()
    for (const t of txs) if (t.type !== 'expense' && t.date >= from && t.date <= now) by.set(t.category, (by.get(t.category) ?? 0) + t.amount)
    const total = [...by.values()].reduce((s, v) => s + v, 0)
    const sources = [...by].sort((a, z) => z[1] - a[1]).slice(0, 5).map(([name, amount]) => ({ name, amount, share: total > 0 ? amount / total : 0 }))
    return { cycle, cycles, stab, last, sources }
  }, [txs, businesses, profile, clock])

  const open = () => {
    setDraft(profile)
    setEditing(true)
  }

  if (!data) {
    return (
      <SubPage title="Mi ingreso">
        <LoadingScene kind="count" label="Revisando cómo te entra la plata…" />
      </SubPage>
    )
  }

  const { cycle, cycles, stab, last, sources } = data
  const kindLabels = profile.kinds.map((k) => INCOME_KINDS.find((x) => x.id === k)?.label).filter(Boolean)
  const cycleLabel = CYCLES.find((c) => c.id === profile.cycle)?.label
  const amountFor = base === 'last' ? (last?.amount ?? 0) : base === 'typical' ? (profile.typical ?? 0) : (stab?.base ?? 0)
  const parts = splitAmounts(amountFor, profile.split)
  const toNext = Math.max(0, Math.round((cycle.end - nowMs()) / DAY))

  const apartar = async () => {
    if (parts.save <= 0) return
    const pockets = await db.pockets.toArray()
    const target = pockets.find((p) => p.kind === 'save')
    if (target) await movePocketMoney(target.id, parts.save)
    else await addPocket({ name: 'Ahorro', kind: 'save', saved: parts.save })
    setDone(`Apartaste ${formatCop(parts.save)} en tu bolsillo de ahorro.`)
    setTimeout(() => setDone(''), 3500)
  }

  return (
    <SubPage
      title="Mi ingreso"
      right={
        <button onClick={open} aria-label="Cambiar cómo me entra la plata" className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-muted">
          <Settings2 size={18} />
        </button>
      }
    >
      {!profile.chosen ? (
        <section className="rise rounded-3xl border border-brand/30 bg-brand/10 p-5">
          <Wallet size={24} className="text-brand-soft" />
          <h2 className="mt-2 font-display text-lg font-bold">Cuéntame cómo te entra la plata</h2>
          <p className="mt-1 text-sm text-ink/85">Cada persona recibe distinto: sueldo, mesada, rebusque, negocio. Con eso armo tu ciclo, tus consejos y cómo repartir cada ingreso, a tu manera.</p>
          <button onClick={open} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white active:scale-[0.98]">
            Contarlo ahora
          </button>
        </section>
      ) : (
        <section className="rise rounded-3xl border border-line bg-surface p-4">
          <p className="text-[11px] font-semibold tracking-wider text-muted">TU MANERA DE RECIBIR</p>
          <p className="mt-1 font-display text-lg font-bold leading-tight">{kindLabels.length ? kindLabels.join(' + ') : 'Sin elegir'}</p>
          <p className="text-sm text-muted">
            {cycleLabel}
            {profile.typical ? ` · unos ${formatCop(profile.typical)}` : ''}
          </p>
        </section>
      )}

      <section className="rise rounded-3xl border border-brand/25 p-5 hero-card">
        <p className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted">
          <CalendarClock size={14} /> {cycle.hasPayday ? 'TU CICLO DE PAGO' : 'ESTE MES'}
        </p>
        <p className="mt-1 font-display text-lg font-bold">{cycle.label}</p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={cycle.dayIn} aria-valuemin={0} aria-valuemax={cycle.days}>
          <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${Math.round((cycle.dayIn / cycle.days) * 100)}%` }} />
        </div>
        <p className="mt-2 text-sm">
          Día <b>{cycle.dayIn}</b> de {cycle.days}
          {cycle.hasPayday && (
            <>
              {' · '}
              {toNext <= 0 ? 'hoy te llega la plata' : toNext === 1 ? 'mañana te llega la plata' : `tu próximo pago en ${toNext} días`}
            </>
          )}
        </p>
      </section>

      <section className="rise rounded-3xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <TrendingUp size={16} className="text-brand-soft" /> Qué tan parejo te entra
        </h2>
        {!stab ? (
          <p className="mt-2 text-sm text-muted">Con 2 ciclos con ingresos anotados te muestro tu ingreso base, tu promedio y cuánto colchón te conviene.</p>
        ) : (
          <>
            <p className="mt-1 text-sm">
              Tu ingreso es <b className={stab.label === 'estable' ? 'text-income' : stab.label === 'variable' ? 'text-warn' : 'text-expense'}>{stab.label}</b>.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Mini label="Base segura" value={formatCop(stab.base)} />
              <Mini label="Promedio" value={formatCop(stab.average)} />
              <Mini label="Tu mejor ciclo" value={formatCop(stab.max)} />
            </div>
            <div className="mt-3 h-32">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cycles} margin={{ left: 0, right: 0 }}>
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#9a9aa5', fontSize: 10 }} />
                  <Tooltip cursor={{ fill: '#ffffff10' }} contentStyle={tooltipStyle} formatter={(v) => formatCop(Number(v))} labelFormatter={(l) => `Ciclo desde ${l}`} />
                  <Bar dataKey="income" name="Ingresos" fill="#2dd4a0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 rounded-2xl bg-elevated p-3 text-xs leading-snug">
              {isFlexible(profile) || stab.label !== 'estable' ? (
                <>
                  Como lo que entra cambia, <b>arma tus gastos fijos con tu base segura</b> ({formatCop(stab.base)}) y lo que llegue de más, apártalo. Tu colchón ideal son <b>{stab.cushionMonths} meses</b> de gastos
                  {stab.avgExpense > 0 ? `: unos ${formatCop(stab.avgExpense * stab.cushionMonths)}` : ''}.
                </>
              ) : (
                <>
                  Te entra parejo: un colchón de <b>{stab.cushionMonths} meses</b> de gastos es suficiente{stab.avgExpense > 0 ? ` (unos ${formatCop(stab.avgExpense * stab.cushionMonths)})` : ''}.
                </>
              )}
            </p>
          </>
        )}
      </section>

      <section className="rise rounded-3xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <PiggyBank size={16} className="text-brand-soft" /> Repartir tu ingreso
        </h2>
        <p className="mt-1 text-xs text-muted">
          Reparto {profile.split.needs} · {profile.split.wants} · {profile.split.save} (necesidades · gustos · ahorro). Cámbialo con el engranaje de arriba.
        </p>
        <div role="radiogroup" aria-label="Sobre cuánto repartir" className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-elevated p-1 text-xs font-semibold">
          {(
            [
              ['last', 'Lo último'],
              ['typical', 'Mi típico'],
              ['safe', 'Mi base'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="radio" aria-checked={base === id} onClick={() => setBase(id)} className={`rounded-xl py-2 ${base === id ? 'bg-brand text-white' : 'text-muted'}`}>
              {label}
            </button>
          ))}
        </div>
        {amountFor > 0 ? (
          <>
            <p className="tabular mt-3 text-center font-display text-3xl font-bold">{formatCop(amountFor)}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Mini label="Necesidades" value={formatCop(parts.needs)} />
              <Mini label="Gustos" value={formatCop(parts.wants)} />
              <Mini label="Ahorro" value={formatCop(parts.save)} tone="text-income" />
            </div>
            <button onClick={() => void apartar()} className="mt-3 w-full rounded-2xl bg-income py-3 font-display text-sm font-bold text-bg active:scale-[0.98]">
              Apartar {formatCop(parts.save)} en ahorro
            </button>
            {done && (
              <p role="status" className="mt-2 text-center text-xs text-income">
                {done}
              </p>
            )}
            <p className="mt-2 text-[11px] text-muted">Apartar es una reserva en tu bolsillo de ahorro: no mueve plata entre cuentas.</p>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">{base === 'typical' ? 'Dime cuánto te entra más o menos (engranaje de arriba).' : base === 'safe' ? 'Necesito 2 ciclos con ingresos para saber tu base.' : 'Anota un ingreso y te digo cómo repartirlo.'}</p>
        )}
      </section>

      {sources.length > 0 && (
        <section className="rise rounded-3xl border border-line bg-surface p-4">
          <h2 className="h-mark font-display text-base font-bold">De dónde ha venido (últimos 90 días)</h2>
          <ul className="mt-2 space-y-3">
            {sources.map((s) => (
              <li key={s.name}>
                <div className="flex justify-between text-sm">
                  <span>{s.name}</span>
                  <span className="tabular font-semibold">{formatCop(s.amount)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div className="h-full rounded-full bg-income" style={{ width: `${Math.max(4, Math.round(s.share * 100))}%` }} />
                </div>
                <p className="mt-0.5 text-[11px] text-muted">{Math.round(s.share * 100)}% de lo que te ha entrado</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Helpful feature="income" />

      {editing && (
        <Sheet title="Cómo te entra la plata" onClose={() => setEditing(false)}>
          <IncomeSetup value={draft} onChange={setDraft} />
          <button
            onClick={() => {
              saveIncome(draft)
              setEditing(false)
            }}
            disabled={draft.kinds.length === 0}
            className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted"
          >
            Guardar
          </button>
          {draft.kinds.length === 0 && <p className="mt-2 text-center text-[11px] text-muted">Elige al menos una opción de dónde te entra la plata.</p>}
        </Sheet>
      )}
    </SubPage>
  )
}

function Mini({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-elevated p-2.5">
      <p className="text-[10px] text-muted">{label}</p>
      <p className={`tabular mt-0.5 font-display text-sm font-bold ${tone}`}>{value}</p>
    </div>
  )
}
