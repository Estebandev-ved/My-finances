import { Check, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../components/Character'
import { ACCOUNT_PRESETS, KINDS, toAccount, type NewKind } from '../lib/accounts'
import { createBusiness } from '../lib/business'
import { DEFAULT_CATEGORIES, setCategories } from '../lib/categories'
import { db } from '../lib/db'
import { FEATURES, PRESETS, setFeatures, type FeatureMap } from '../lib/features'
import { IncomeSetup } from '../components/IncomeSetup'
import { DEFAULT_INCOME, saveIncome, type IncomeProfile } from '../lib/income'
import { refreshRate } from '../lib/rates'

type Step = 'uso' | 'cuentas' | 'ingresos' | 'negocios' | 'meta' | 'categorias'

const GOAL_IDEAS = ['Celular nuevo', 'Viaje', 'Fondo de imprevistos', 'Pagar una deuda', 'Moto o carro', 'Estudiar']
interface Pick {
  name: string
  kind: NewKind
}

const chip = (on: boolean) => `flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${on ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-surface text-muted'}`
const field = 'min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'

/** Bienvenida en pasos: la persona arma Myfinance a su medida. Todo se puede cambiar después. */
export function Onboarding({ name, onDone }: { name: string; onDone: () => void }) {
  const [step, setStep] = useState<Step>('uso')
  const [on, setOn] = useState<FeatureMap>(PRESETS[0].on)
  const [accounts, setAccounts] = useState<Pick[]>([{ name: 'Efectivo', kind: 'cash' }])
  const [custom, setCustom] = useState('')
  const [customKind, setCustomKind] = useState<NewKind>('bank')
  const [businesses, setBusinesses] = useState<string[]>([''])
  const [income, setIncome] = useState<string[]>(DEFAULT_CATEGORIES.income)
  const [expense, setExpense] = useState<string[]>(DEFAULT_CATEGORIES.expense)
  const [busy, setBusy] = useState(false)
  const [inc, setInc] = useState<IncomeProfile>(DEFAULT_INCOME)
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')

  const steps: Step[] = ['uso', 'cuentas', 'ingresos', ...(on.business ? (['negocios'] as Step[]) : []), ...(on.goals ? (['meta'] as Step[]) : []), 'categorias']
  const index = steps.indexOf(step)
  const last = index === steps.length - 1
  const hasAccount = (n: string) => accounts.some((a) => a.name.toLowerCase() === n.toLowerCase())

  const togglePreset = (p: Pick) => setAccounts(hasAccount(p.name) ? accounts.filter((a) => a.name.toLowerCase() !== p.name.toLowerCase()) : [...accounts, p])

  const addCustom = () => {
    const n = custom.trim().slice(0, 24)
    if (!n || hasAccount(n)) return setCustom('')
    setAccounts([...accounts, { name: n, kind: customKind }])
    setCustom('')
  }

  const finish = async () => {
    setBusy(true)
    const list = accounts.length > 0 ? accounts : [{ name: 'Efectivo', kind: 'cash' as NewKind }]
    const hasCrypto = list.some((a) => a.kind === 'crypto')
    await db.transaction('rw', db.accounts, async () => {
      await db.accounts.clear()
      await db.accounts.bulkAdd(list.map((a) => toAccount({ name: a.name, kind: a.kind })) as never[])
    })
    for (const b of on.business ? businesses : []) if (b.trim()) await createBusiness(b, 'store')
    await setCategories(income, expense)
    if (inc.kinds.length > 0) saveIncome(inc)
    const target = Number(goalTarget.replace(/\D/g, '') || 0)
    if (on.goals && goalName.trim() && target > 0) await db.goals.add({ name: goalName.trim().slice(0, 40), target, saved: 0, createdAt: Date.now() } as never)
    setFeatures({ ...on, investing: on.investing || hasCrypto })
    if (hasCrypto) void refreshRate(true)
    onDone()
  }

  const sameAs = (p: FeatureMap) => FEATURES.every((f) => p[f.id] === on[f.id])

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 24px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
      <div className="flex gap-1.5" role="img" aria-label={`Paso ${index + 1} de ${steps.length}`}>
        {steps.map((s, i) => (
          <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= index ? 'bg-brand' : 'bg-line'}`} />
        ))}
      </div>

      {step === 'uso' && (
        <>
          <div className="mt-5 flex items-center gap-3">
            <Avatar name="rufo" size={56} />
            <h1 className="font-display text-2xl font-bold leading-tight">¿Cómo vas a usar Myfinance, {name.split(' ')[0]}?</h1>
          </div>
          <p className="mt-3 text-sm text-muted">Mostramos solo lo que te sirve. Todo lo puedes cambiar después en Más → Ajustes.</p>
          <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="Combinaciones rápidas">
            {PRESETS.map((p) => (
              <button key={p.id} onClick={() => setOn(p.on)} aria-pressed={sameAs(p.on)} className={`rounded-2xl border p-3 text-left transition-colors ${sameAs(p.on) ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
                <span className="block text-sm font-semibold">{p.title}</span>
                <span className="mt-0.5 block text-[11px] leading-tight text-muted">{p.hint}</span>
              </button>
            ))}
          </div>
          <h2 className="mt-6 font-display text-sm font-bold">Ajusta a tu gusto</h2>
          <ul className="mt-2 space-y-2">
            {FEATURES.map((f) => (
              <li key={f.id}>
                <button role="switch" aria-checked={on[f.id]} onClick={() => setOn({ ...on, [f.id]: !on[f.id] })} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left">
                  <span className={`flex size-6 shrink-0 items-center justify-center rounded-lg border-2 ${on[f.id] ? 'border-brand bg-brand text-white' : 'border-line'}`}>{on[f.id] && <Check size={15} strokeWidth={3} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{f.title}</span>
                    <span className="block text-[11px] text-muted">{f.hint}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {step === 'cuentas' && (
        <>
          <h1 className="mt-5 font-display text-2xl font-bold leading-tight">¿Dónde tienes tu plata?</h1>
          <p className="mt-2 text-sm text-muted">Elige tus bancos, billeteras virtuales y cripto. Luego les pones el saldo en Ahorro. Si no está la tuya, agrégala abajo.</p>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Bancos y billeteras">
            {ACCOUNT_PRESETS.map((p) => (
              <button key={p.name} onClick={() => togglePreset(p)} aria-pressed={hasAccount(p.name)} className={chip(hasAccount(p.name))}>
                {hasAccount(p.name) && <Check size={14} />} {p.name}
              </button>
            ))}
            {accounts
              .filter((a) => !ACCOUNT_PRESETS.some((p) => p.name.toLowerCase() === a.name.toLowerCase()))
              .map((a) => (
                <button key={a.name} onClick={() => setAccounts(accounts.filter((x) => x !== a))} className={chip(true)} aria-label={`Quitar ${a.name}`}>
                  {a.name} <X size={13} />
                </button>
              ))}
          </div>

          <h2 className="mt-6 font-display text-sm font-bold">¿Usas otra?</h2>
          <div className="mt-2 flex gap-2">
            <input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCustom()} maxLength={24} placeholder="Ej. Bitso, Lulo Bank, RappiPay" aria-label="Nombre de otra cuenta" className={field} />
            <button onClick={addCustom} aria-label="Agregar cuenta" disabled={!custom.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white disabled:bg-elevated disabled:text-muted">
              <Plus size={18} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Tipo de la otra cuenta">
            {KINDS.map((k) => (
              <button key={k.id} role="radio" aria-checked={customKind === k.id} onClick={() => setCustomKind(k.id)} className={`rounded-full border px-3 py-1 text-xs ${customKind === k.id ? 'border-brand text-brand-soft' : 'border-line text-muted'}`}>
                {k.label}
              </button>
            ))}
          </div>
        </>
      )}

      {step === 'ingresos' && (
        <>
          <h1 className="mt-5 font-display text-2xl font-bold leading-tight">¿Cómo te entra la plata?</h1>
          <p className="mt-2 text-sm text-muted">Cada persona recibe distinto, y Myfinance se arma a tu manera: tu ciclo de pago, tus consejos y cómo repartir cada ingreso. Puedes saltarte este paso y contarlo después.</p>
          <div className="mt-5">
            <IncomeSetup value={inc} onChange={setInc} />
          </div>
        </>
      )}

      {step === 'negocios' && (
        <>
          <h1 className="mt-5 font-display text-2xl font-bold leading-tight">¿Cómo se llama tu negocio?</h1>
          <p className="mt-2 text-sm text-muted">Ponle el nombre que quieras. Si tienes más de uno, agrégalos. También puedes crearlos después en Negocios.</p>
          <ul className="mt-4 space-y-2">
            {businesses.map((b, i) => (
              <li key={i} className="flex gap-2">
                <input value={b} onChange={(e) => setBusinesses(businesses.map((x, j) => (j === i ? e.target.value : x)))} maxLength={24} placeholder="Ej. Empanadas, Ropa, Tatuajes" aria-label={`Negocio ${i + 1}`} className={field} />
                {businesses.length > 1 && (
                  <button onClick={() => setBusinesses(businesses.filter((_, j) => j !== i))} aria-label="Quitar negocio" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-elevated text-muted">
                    <X size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {businesses.length < 5 && (
            <button onClick={() => setBusinesses([...businesses, ''])} className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-brand-soft">
              <Plus size={15} /> Otro negocio
            </button>
          )}
        </>
      )}

      {step === 'meta' && (
        <>
          <h1 className="mt-5 font-display text-2xl font-bold leading-tight">¿Para qué quieres ahorrar?</h1>
          <p className="mt-2 text-sm text-muted">Quien ahorra con un porqué lo logra más. Elige una idea o escribe la tuya. Puedes saltarte este paso.</p>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Ideas de metas">
            {GOAL_IDEAS.map((g) => (
              <button key={g} onClick={() => setGoalName(goalName === g ? '' : g)} aria-pressed={goalName === g} className={chip(goalName === g)}>
                {goalName === g && <Check size={14} />} {g}
              </button>
            ))}
          </div>
          <label htmlFor="goal-name" className="mt-5 block text-xs text-muted">
            O escribe la tuya
          </label>
          <input id="goal-name" value={goalName} onChange={(e) => setGoalName(e.target.value)} maxLength={40} placeholder="Ej. Mi primer computador" className={`mt-1 ${field} w-full`} />
          <label htmlFor="goal-target" className="mt-4 block text-xs text-muted">
            ¿Cuánto necesitas? (COP)
          </label>
          <input id="goal-target" value={Number(goalTarget.replace(/\D/g, '') || 0) ? Number(goalTarget.replace(/\D/g, '')).toLocaleString('es-CO') : ''} onChange={(e) => setGoalTarget(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="0" className={`tabular mt-1 ${field} w-full`} />
        </>
      )}

      {step === 'categorias' && (
        <>
          <h1 className="mt-5 font-display text-2xl font-bold leading-tight">¿Qué categorías usas?</h1>
          <p className="mt-2 text-sm text-muted">Quita las que no te sirvan y agrega las tuyas. Siempre las puedes cambiar en Más → Categorías.</p>
          <CategoryPicker title="Ingresos" options={DEFAULT_CATEGORIES.income} chosen={income} onChange={setIncome} />
          <CategoryPicker title="Gastos" options={DEFAULT_CATEGORIES.expense} chosen={expense} onChange={setExpense} />
        </>
      )}

      <div className="mt-auto flex gap-2 pt-8">
        {index > 0 && (
          <button onClick={() => setStep(steps[index - 1])} disabled={busy} className="rounded-2xl bg-elevated px-5 py-3.5 text-sm font-semibold">
            Atrás
          </button>
        )}
        <button onClick={() => (last ? void finish() : setStep(steps[index + 1]))} disabled={busy} className="flex-1 rounded-2xl bg-brand py-3.5 font-display font-bold text-white disabled:opacity-60">
          {busy ? 'Preparando…' : last ? 'Empezar' : 'Siguiente'}
        </button>
      </div>
    </div>
  )
}

function CategoryPicker({ title, options, chosen, onChange }: { title: string; options: string[]; chosen: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState('')
  const extras = chosen.filter((c) => !options.includes(c))
  const toggle = (c: string) => onChange(chosen.includes(c) ? chosen.filter((x) => x !== c) : [...chosen, c])
  const add = () => {
    const n = text.trim().slice(0, 24)
    if (n && !chosen.some((c) => c.toLowerCase() === n.toLowerCase())) onChange([...chosen, n])
    setText('')
  }

  return (
    <section className="mt-5">
      <h2 className="font-display text-sm font-bold">{title}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {[...options, ...extras].map((c) => (
          <button key={c} onClick={() => toggle(c)} aria-pressed={chosen.includes(c)} className={chip(chosen.includes(c))}>
            {chosen.includes(c) && <Check size={13} />} {c}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} maxLength={24} placeholder={`Otra de ${title.toLowerCase()}`} aria-label={`Otra categoría de ${title.toLowerCase()}`} className={field} />
        <button onClick={add} aria-label={`Agregar categoría de ${title.toLowerCase()}`} disabled={!text.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white disabled:bg-elevated disabled:text-muted">
          <Plus size={18} />
        </button>
      </div>
    </section>
  )
}
