import { Check, Copy, LogOut, Plus, Trash2, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Avatar } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { formatCop } from '../lib/format'
import { addContribution, createGroup, deleteContribution, deleteGroup, joinGroup, leaveGroup, prettyJoin, useGroup, useMyGroups, type GroupDoc } from '../lib/groups'
import { normalizeCode } from '../lib/members'
import { useSession } from '../lib/session'
import { todayIso } from '../lib/clock'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'
const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long' })

/** Metas en grupo: un viaje, un regalo… cada quien anota lo que aporta y todos ven el avance. */
export function GroupGoals() {
  const session = useSession()
  const groups = useMyGroups(session.uid)
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const [open, setOpen] = useState<string | null>(null)

  return (
    <section className="space-y-3" aria-label="Metas en grupo">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Users size={16} className="text-brand-soft" /> Metas en grupo
        </h2>
        <div className="flex gap-2">
          <button onClick={() => setJoining(true)} className="rounded-full bg-elevated px-3 py-1.5 text-xs font-bold active:scale-95">
            Tengo un código
          </button>
          <button onClick={() => setCreating(true)} className="flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white active:scale-95">
            <Plus size={14} /> Crear
          </button>
        </div>
      </div>

      {groups && groups.length === 0 && <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Crea una meta con tus amigos (un viaje, un regalo) y compártanles el código para que se unan.</p>}

      {groups?.map((g) => (
        <GroupCard key={g.gid} gid={g.gid} onOpen={() => setOpen(g.gid)} />
      ))}

      {creating && <CreateSheet onClose={() => setCreating(false)} onCreated={(gid) => setOpen(gid)} />}
      {joining && <JoinSheet onClose={() => setJoining(false)} />}
      {open && <GroupDetail gid={open} onClose={() => setOpen(null)} />}
    </section>
  )
}

function GroupCard({ gid, onOpen }: { gid: string; onOpen: () => void }) {
  const { group, members, contributions } = useGroup(gid)
  if (group === undefined) return <div className="skeleton h-24" />
  if (group === null) return <StaleCard gid={gid} />
  const total = contributions.reduce((s, c) => s + c.amount, 0)
  const pct = Math.min(100, (total / group.target) * 100)

  return (
    <button onClick={onOpen} className="block w-full rounded-2xl border border-line bg-surface p-4 text-left active:bg-elevated">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">{group.name}</span>
        <span className="tabular text-sm font-bold text-brand-soft">{Math.round(pct)}%</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-[width] duration-500 ${pct >= 100 ? 'bg-income' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="tabular mt-2 text-xs text-muted">
        {formatCop(total)} de {formatCop(group.target)} · {members.length} {members.length === 1 ? 'persona' : 'personas'}
      </p>
    </button>
  )
}

/** El grupo ya no existe o te sacaron: dejamos limpiar el atajo. */
function StaleCard({ gid }: { gid: string }) {
  const { uid } = useSession()
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-sm">
      <span className="flex-1 text-muted">Una meta en grupo ya no está disponible.</span>
      <button onClick={() => void leaveGroup(uid, gid)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
        Quitar
      </button>
    </div>
  )
}

function CreateSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (gid: string) => void }) {
  const session = useSession()
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [deadline, setDeadline] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const targetN = Number(target.replace(/\D/g, '') || 0)
  const valid = name.trim() !== '' && targetN > 0

  const save = async () => {
    if (!valid) return
    setBusy(true)
    setError('')
    try {
      const { gid } = await createGroup(session.uid, session.name, { name: name.trim(), target: targetN, deadline: deadline ? new Date(`${deadline}T12:00:00`).getTime() : undefined })
      onClose()
      onCreated(gid) // abrimos la meta recién creada para mostrar el código a compartir
    } catch {
      setError('No se pudo crear. Revisa tu conexión.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Nueva meta en grupo" onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="gg-name">
        ¿Qué van a lograr juntos?
      </label>
      <input id="gg-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ej. Viaje a San Andrés" className={input} />
      <label className="mt-3 block text-xs text-muted" htmlFor="gg-target">
        ¿Cuánto necesitan entre todos? (COP)
      </label>
      <input id="gg-target" value={targetN ? formatCop(targetN) : ''} onChange={(e) => setTarget(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
      <label className="mt-3 block text-xs text-muted" htmlFor="gg-date">
        ¿Para cuándo? (opcional)
      </label>
      <input id="gg-date" type="date" value={deadline} min={todayIso()} onChange={(e) => setDeadline(e.target.value)} className={input} />
      {error && (
        <p role="alert" className="mt-3 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void save()} disabled={!valid || busy} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        {busy ? 'Creando…' : 'Crear meta'}
      </button>
      <p className="mt-2 text-[11px] text-muted">Después te damos un código de 6 caracteres para que tus amigos se unan.</p>
    </Sheet>
  )
}

function JoinSheet({ onClose }: { onClose: () => void }) {
  const session = useSession()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const clean = normalizeCode(code)

  return (
    <Sheet title="Unirme a una meta" onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="gj">
        Código de la meta (6 caracteres)
      </label>
      <input id="gj" value={prettyJoin(clean.slice(0, 6))} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC-123" className="tabular mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-3.5 font-display text-lg tracking-widest outline-none placeholder:text-muted focus:border-brand" />
      {error && (
        <p role="alert" className="mt-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button
        onClick={async () => {
          setBusy(true)
          setError('')
          try {
            await joinGroup(session.uid, session.name, code)
            onClose()
          } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo entrar.')
            setBusy(false)
          }
        }}
        disabled={clean.length !== 6 || busy}
        className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted"
      >
        {busy ? 'Entrando…' : 'Unirme'}
      </button>
    </Sheet>
  )
}

function GroupDetail({ gid, onClose }: { gid: string; onClose: () => void }) {
  const session = useSession()
  const { group, members, contributions } = useGroup(gid)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState<'leave' | 'delete' | null>(null)
  const amountN = Number(amount.replace(/\D/g, '') || 0)

  const perPerson = useMemo(() => {
    const m = new Map<string, { name: string; total: number }>()
    for (const c of contributions) m.set(c.uid, { name: c.name, total: (m.get(c.uid)?.total ?? 0) + c.amount })
    for (const p of members) if (!m.has(p.uid)) m.set(p.uid, { name: p.name, total: 0 })
    return [...m.values()].sort((a, z) => z.total - a.total)
  }, [contributions, members])

  if (!group) return null
  const total = contributions.reduce((s, c) => s + c.amount, 0)
  const pct = Math.min(100, (total / group.target) * 100)
  const isOwner = group.ownerId === session.uid

  const copy = async (g: GroupDoc) => {
    const text = `Únete a nuestra meta "${g.name}" en Myfinance (Más → Metas → Tengo un código): ${prettyJoin(g.joinCode)}`
    try {
      if (navigator.share) await navigator.share({ title: 'Myfinance', text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }
    } catch {
      /* canceló */
    }
  }

  return (
    <Sheet title={group.name} onClose={onClose}>
      <div className="flex items-baseline justify-between">
        <p className="tabular font-display text-2xl font-bold">{formatCop(total)}</p>
        <p className="tabular text-sm text-muted">de {formatCop(group.target)}</p>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-[width] duration-500 ${pct >= 100 ? 'bg-income' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {pct >= 100 ? '¡Meta cumplida entre todos!' : `Faltan ${formatCop(group.target - total)}`}
        {group.deadline ? ` · para el ${dateFmt.format(group.deadline)}` : ''}
      </p>

      <button onClick={() => void copy(group)} className="mt-4 flex w-full items-center justify-between rounded-2xl border border-dashed border-line bg-elevated px-4 py-3 text-left">
        <span>
          <span className="block text-[11px] text-muted">Código para invitar</span>
          <span className="tabular block font-display text-xl font-bold tracking-widest">{prettyJoin(group.joinCode)}</span>
        </span>
        {copied ? <Check size={18} className="text-income" /> : <Copy size={18} className="text-muted" />}
      </button>

      <h3 className="mt-5 font-display text-sm font-bold">Quién ha aportado</h3>
      <ul className="mt-2 divide-y divide-line">
        {perPerson.map((p) => (
          <li key={p.name} className="flex items-center gap-3 py-2 text-sm">
            <Avatar name="rufo" size={28} />
            <span className="flex-1 truncate">{p.name}</span>
            <span className="tabular font-semibold">{formatCop(p.total)}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-5 font-display text-sm font-bold">Anotar mi aporte</h3>
      <div className="mt-2 flex gap-2">
        <input value={amountN ? formatCop(amountN) : ''} onChange={(e) => setAmount(e.target.value.slice(0, 12))} inputMode="numeric" placeholder="$ 0" aria-label="Monto del aporte" className="tabular w-32 rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm outline-none focus:border-brand" />
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={40} placeholder="Nota (opcional)" aria-label="Nota del aporte" className="min-w-0 flex-1 rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm outline-none focus:border-brand" />
      </div>
      <button
        onClick={async () => {
          await addContribution(gid, session.uid, session.name, amountN, note.trim() || undefined)
          setAmount('')
          setNote('')
        }}
        disabled={amountN <= 0}
        className="mt-2 w-full rounded-2xl bg-income py-3 font-display font-bold text-bg disabled:bg-elevated disabled:text-muted"
      >
        Aportar
      </button>
      <p className="mt-1.5 text-[11px] text-muted">Es un registro entre ustedes: no mueve plata de tus cuentas.</p>

      {contributions.length > 0 && (
        <>
          <h3 className="mt-5 font-display text-sm font-bold">Últimos aportes</h3>
          <ul className="mt-2 divide-y divide-line text-sm">
            {contributions.slice(0, 8).map((c) => (
              <li key={c.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 truncate">
                  <b>{c.name}</b> {c.note && <span className="text-muted">· {c.note}</span>}
                </span>
                <span className="tabular text-income">+{formatCop(c.amount)}</span>
                {c.uid === session.uid && (
                  <button aria-label="Borrar mi aporte" onClick={() => void deleteContribution(gid, c.id)} className="text-muted">
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {confirm ? (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
          <span className="flex-1">{confirm === 'delete' ? '¿Borrar la meta para todos?' : '¿Salirte de la meta?'}</span>
          <button onClick={() => setConfirm(null)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
            No
          </button>
          <button
            onClick={async () => {
              if (confirm === 'delete') await deleteGroup(session.uid, group)
              else await leaveGroup(session.uid, gid)
              onClose()
            }}
            className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
          >
            Sí
          </button>
        </div>
      ) : (
        <button onClick={() => setConfirm(isOwner ? 'delete' : 'leave')} className="mt-5 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
          <LogOut size={13} /> {isOwner ? 'Borrar esta meta (para todos)' : 'Salirme de esta meta'}
        </button>
      )}
    </Sheet>
  )
}
