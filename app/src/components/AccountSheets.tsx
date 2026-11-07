import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ACCOUNT_PRESETS, KINDS, canDeleteAccount, toAccount, type NewKind } from '../lib/accounts'
import { db, toCop, type Account } from '../lib/db'
import { playFlow } from '../lib/flow'
import { formatCop } from '../lib/format'
import { transferMoney, type Owner } from '../lib/money'
import { useFx } from '../lib/rates'
import { parseNumber } from '../lib/savings'
import { Sheet } from './Sheet'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'

/** Elegir de quién es la plata de una cuenta: tuya o del negocio. Mantener esto separado evita confundir tu plata con la del negocio. */
export function OwnerPicker({ value, onChange }: { value: Owner; onChange: (o: Owner) => void }) {
  const opts: { id: Owner; label: string; hint: string }[] = [
    { id: 'personal', label: 'Mía', hint: 'Para mis gastos y ahorros' },
    { id: 'business', label: 'Del negocio', hint: 'Ventas e insumos' },
  ]
  return (
    <>
      <p className="mt-3 text-xs text-muted">¿De quién es esta plata?</p>
      <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Dueño de la cuenta">
        {opts.map((o) => (
          <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={`rounded-xl border p-2.5 text-left ${value === o.id ? 'border-brand bg-brand/10' : 'border-line bg-elevated'}`}>
            <span className="block text-sm font-semibold">{o.label}</span>
            <span className="block text-xs leading-tight text-muted">{o.hint}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/** Agregar un banco, billetera virtual, cripto o efectivo. */
export function AddAccountSheet({ onClose }: { onClose: () => void }) {
  const fx = useFx()
  const existing = useLiveQuery(() => db.accounts.toArray())
  const [name, setName] = useState('')
  const [kind, setKind] = useState<NewKind>('bank')
  const [balance, setBalance] = useState('')
  const [owner, setOwner] = useState<Owner>('personal')
  const [error, setError] = useState('')
  const bal = balance.trim() === '' ? 0 : parseNumber(balance)
  const valid = name.trim() !== '' && bal !== null

  const taken = (n: string) => existing?.some((a) => a.name.toLowerCase() === n.trim().toLowerCase())

  const save = async () => {
    if (!valid || bal === null) return
    if (taken(name)) return setError('Ya tienes una cuenta con ese nombre.')
    await db.accounts.add({ ...toAccount({ name, kind, balance: bal, usdtRate: fx.rate ?? 4000 }), owner } as Account)
    onClose()
  }

  return (
    <Sheet title="Agregar cuenta" onClose={onClose}>
      <p className="text-xs text-muted">Toca la tuya o escribe el nombre:</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {ACCOUNT_PRESETS.filter((p) => !taken(p.name)).map((p) => (
          <button
            key={p.name}
            onClick={() => {
              setName(p.name)
              setKind(p.kind)
              setError('')
            }}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${name === p.name ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}
          >
            {p.name}
          </button>
        ))}
      </div>

      <label className="mt-4 block text-xs text-muted" htmlFor="an">
        Nombre
      </label>
      <input id="an" value={name} onChange={(e) => (setName(e.target.value), setError(''))} maxLength={24} placeholder="Ej. Bancolombia, Nequi, Binance" className={input} />

      <p className="mt-3 text-xs text-muted">Tipo</p>
      <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de cuenta">
        {KINDS.map((k) => (
          <button key={k.id} role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)} className={`rounded-xl border p-2.5 text-left ${kind === k.id ? 'border-brand bg-brand/10' : 'border-line bg-elevated'}`}>
            <span className="block text-sm font-semibold">{k.label}</span>
            <span className="block text-xs leading-tight text-muted">{k.hint}</span>
          </button>
        ))}
      </div>

      <OwnerPicker value={owner} onChange={setOwner} />

      <label className="mt-3 block text-xs text-muted" htmlFor="ab">
        ¿Cuánto tienes ahora? {kind === 'crypto' ? '(en USDT)' : '(COP)'}
      </label>
      <input id="ab" value={balance} onChange={(e) => setBalance(e.target.value)} inputMode="decimal" placeholder="0" className={`tabular ${input}`} />
      {kind === 'crypto' && <p className="mt-1 text-xs text-muted">El valor en pesos se calcula con el precio del dólar en vivo{fx.rate ? ` (1 USDT = ${formatCop(fx.rate)})` : ''}.</p>}

      {error && (
        <p role="alert" className="mt-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void save()} disabled={!valid} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Agregar
      </button>
    </Sheet>
  )
}

/** Borrar una cuenta: solo si no tiene movimientos ni plata (si no, se explica por qué). */
export function DeleteAccount({ account, onClose }: { account: Account; onClose: () => void }) {
  const [state, setState] = useState<'idle' | 'confirm' | 'blocked'>('idle')

  if (state === 'blocked') {
    return <p className="mt-3 rounded-2xl bg-elevated p-3 text-xs text-muted">No se puede borrar: tiene movimientos o saldo. Pon su saldo en 0 y bórrala solo si nunca la usaste; si no, déjala (puedes cambiarle el nombre).</p>
  }
  if (state === 'confirm') {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
        <span className="flex-1">¿Borrar {account.name}?</span>
        <button onClick={() => setState('idle')} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
          No
        </button>
        <button
          onClick={async () => {
            if (!(await canDeleteAccount(account))) return setState('blocked')
            await db.accounts.delete(account.id)
            onClose()
          }}
          className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
        >
          Borrar
        </button>
      </div>
    )
  }
  return (
    <button onClick={() => setState('confirm')} className="mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
      <Trash2 size={13} /> Borrar cuenta
    </button>
  )
}

/** Mover plata de una cuenta a otra (por ejemplo, sacar tu sueldo del negocio). No cuenta como ingreso ni gasto. */
export function TransferSheet({ accounts, onClose }: { accounts: Account[]; onClose: () => void }) {
  const [from, setFrom] = useState<number | null>(accounts[0]?.id ?? null)
  const [to, setTo] = useState<number | null>(accounts[1]?.id ?? null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const n = Number(amount.replace(/\D/g, '') || 0)
  const source = accounts.find((a) => a.id === from)

  const chips = (value: number | null, set: (id: number) => void, skip: number | null) => (
    <div className="mt-1.5 flex flex-wrap gap-2">
      {accounts
        .filter((a) => a.id !== skip)
        .map((a) => (
          <button key={a.id} onClick={() => (set(a.id), setError(''))} aria-pressed={value === a.id} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${value === a.id ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}>
            {a.name}
          </button>
        ))}
    </div>
  )

  const move = async () => {
    if (from === null || to === null || busy) return
    setBusy(true)
    try {
      const a = accounts.find((x) => x.id === from)
      const b = accounts.find((x) => x.id === to)
      await transferMoney(from, to, n, note)
      if (a && b) playFlow({ tone: 'transfer', amount: n, from: { label: a.name, before: toCop(a), after: toCop(a) - n }, to: { label: b.name, before: toCop(b), after: toCop(b) + n } })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo mover la plata.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Mover plata" onClose={onClose}>
      <p className="text-xs text-muted">Pasa plata de una cuenta a otra. No es un gasto ni un ingreso: solo cambia dónde está.</p>
      <p className="mt-3 text-xs font-semibold">Sale de</p>
      {chips(from, setFrom, to)}
      {source && <p className="tabular mt-1.5 text-xs text-muted">Tiene {formatCop(toCop(source))}</p>}
      <p className="mt-3 flex items-center gap-1 text-xs font-semibold">
        Llega a <ArrowRight size={12} />
      </p>
      {chips(to, setTo, from)}

      <label className="mt-3 block text-xs text-muted" htmlFor="tr-amount">
        ¿Cuánto?
      </label>
      <input id="tr-amount" value={n ? formatCop(n) : ''} onChange={(e) => (setAmount(e.target.value.slice(0, 14)), setError(''))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
      <label className="mt-3 block text-xs text-muted" htmlFor="tr-note">
        Nota (opcional)
      </label>
      <input id="tr-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={40} placeholder="Ej. Mi sueldo del mes" className={input} />

      {error && (
        <p role="alert" className="mt-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void move()} disabled={from === null || to === null || n <= 0 || busy} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Mover
      </button>
    </Sheet>
  )
}
