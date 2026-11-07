import { Check, Copy, LogOut, Plus, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/Scenes'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { UserAvatar } from '../components/UserAvatar'
import { DEFAULT_AVATAR, PROFESSIONS } from '../lib/avatar'
import { createChallenge, deleteChallenge, joinChallenge, leaveChallenge, METRICS, useChallenge, useMyChallenges, type Metric } from '../lib/challenges'
import { prettyJoin } from '../lib/groups'
import { normalizeCode } from '../lib/members'
import { useSession } from '../lib/session'
import { nowMs } from '../lib/clock'
import { Glyph } from '../components/Glyph'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'
const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
const unitOf = (m: Metric) => METRICS.find((x) => x.id === m)?.unit ?? ''
const MEDAL_TONES = ['text-warn', 'text-muted', 'text-brand-soft']
const medal = (i: number) => <Glyph k="🥇" size={18} className={MEDAL_TONES[i]} />

/** Retos entre amigos: todos compiten por un número (días anotando, racha o % de ahorro), nunca por montos. */
export function ChallengesPage() {
  const session = useSession()
  const list = useMyChallenges(session.uid)
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Liga semanal en un toque: 7 días, compitiendo por la ruta diaria; se abre para mostrar el código
  const quickLeague = async () => {
    setBusy(true)
    setError('')
    try {
      const { cid } = await createChallenge(session.uid, session.name, { name: `Liga ${dateFmt.format(nowMs())}`, metric: 'path', days: 7 })
      setOpen(cid)
    } catch {
      setError('No se pudo crear la liga. Revisa tu conexión.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <SubPage
      title="Retos"
      right={
        <button onClick={() => setCreating(true)} aria-label="Crear reto" className="flex size-11 items-center justify-center rounded-full bg-brand text-white active:scale-95">
          <Plus size={20} />
        </button>
      }
    >
      <p className="rise text-sm text-muted">Reta a tus amigos a ver quién mantiene mejores hábitos. Solo se comparte un número por persona, nunca tus montos.</p>

      <button onClick={() => void quickLeague()} disabled={busy} className="rise t-bar flex w-full items-center gap-3 p-3.5 text-left active:scale-[0.99] disabled:opacity-60">
        <Trophy size={22} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-tight">{busy ? 'Creando…' : 'Liga de esta semana'}</span>
          <span className="block text-xs text-muted">Un toque: 7 días, gana quien complete más su ruta diaria. Comparte el código a tu parche.</span>
        </span>
      </button>
      {error && (
        <p role="alert" className="text-sm text-expense">
          {error}
        </p>
      )}

      <button onClick={() => setJoining(true)} className="rise w-full rounded-2xl border border-dashed border-line bg-surface py-3 text-sm font-semibold active:bg-elevated">
        Tengo un código de reto
      </button>

      {list && list.length === 0 && <EmptyState who="brownie" bubble="¿Quién ahorra más? ¡Reta a tu parche!" title="Aún no estás en ningún reto" text="Crea uno con el + y compártele el código a tu parche." />}

      {list?.map((c) => (
        <ChallengeCard key={c.cid} cid={c.cid} onOpen={() => setOpen(c.cid)} />
      ))}

      {creating && <CreateSheet onClose={() => setCreating(false)} onCreated={(cid) => setOpen(cid)} />}
      {joining && <JoinSheet onClose={() => setJoining(false)} />}
      {open && <Detail cid={open} onClose={() => setOpen(null)} />}
    </SubPage>
  )
}

function ChallengeCard({ cid, onOpen }: { cid: string; onOpen: () => void }) {
  const { uid } = useSession()
  const { challenge, scores } = useChallenge(cid)
  if (challenge === undefined) return <div className="skeleton h-24" />
  if (challenge === null)
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-sm">
        <span className="flex-1 text-muted">Un reto ya no está disponible.</span>
        <button onClick={() => void leaveChallenge(uid, cid)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
          Quitar
        </button>
      </div>
    )
  const rank = scores.findIndex((s) => s.uid === uid) + 1
  const over = nowMs() > challenge.endAt
  return (
    <button onClick={onOpen} className="block w-full rounded-2xl border border-line bg-surface p-4 text-left active:bg-elevated">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate font-semibold">{challenge.name}</span>
        <span className="shrink-0 text-xs text-muted">{over ? 'Terminó' : `hasta ${dateFmt.format(challenge.endAt)}`}</span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {METRICS.find((m) => m.id === challenge.metric)?.label} · {scores.length} {scores.length === 1 ? 'persona' : 'personas'}
        {rank > 0 && (
          <span className="ml-1 font-semibold text-brand-soft">
            · vas {rank}.º {rank <= 3 ? medal(rank - 1) : null}
          </span>
        )}
      </p>
    </button>
  )
}

function CreateSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (cid: string) => void }) {
  const session = useSession()
  const [name, setName] = useState('')
  const [metric, setMetric] = useState<Metric>('days')
  const [days, setDays] = useState(7)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!name.trim()) return
    setBusy(true)
    setError('')
    try {
      const { cid } = await createChallenge(session.uid, session.name, { name: name.trim(), metric, days })
      onClose()
      onCreated(cid) // abrimos el reto recién creado para mostrar el código a compartir
    } catch {
      setError('No se pudo crear. Revisa tu conexión.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Nuevo reto" onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="ch-name">
        ¿Cómo se llama el reto?
      </label>
      <input id="ch-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ej. Parche ahorrador" className={input} />

      <p className="mt-3 text-xs text-muted">¿Qué compiten?</p>
      <div className="mt-1 space-y-2">
        {METRICS.map((m) => (
          <button key={m.id} onClick={() => setMetric(m.id)} className={`block w-full rounded-xl border p-3 text-left ${metric === m.id ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
            <span className="block text-sm font-semibold">{m.label}</span>
            <span className="block text-[11px] text-muted">{m.hint}</span>
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted">¿Cuánto dura?</p>
      <div className="mt-1 flex gap-2">
        {[7, 14, 30].map((d) => (
          <button key={d} onClick={() => setDays(d)} className={`flex-1 rounded-xl border py-2 text-sm font-semibold ${days === d ? 'border-brand bg-brand/10' : 'border-line bg-surface text-muted'}`}>
            {d} días
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void save()} disabled={!name.trim() || busy} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        {busy ? 'Creando…' : 'Crear reto'}
      </button>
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
    <Sheet title="Unirme a un reto" onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="chj">
        Código del reto (6 caracteres)
      </label>
      <input id="chj" value={prettyJoin(clean.slice(0, 6))} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC-123" className="tabular mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-3.5 font-display text-lg tracking-widest outline-none placeholder:text-muted focus:border-brand" />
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
            await joinChallenge(session.uid, session.name, code)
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

function Detail({ cid, onClose }: { cid: string; onClose: () => void }) {
  const session = useSession()
  const { challenge, scores } = useChallenge(cid)
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState(false)
  if (!challenge) return null
  const isOwner = challenge.ownerId === session.uid
  const over = nowMs() > challenge.endAt
  const unit = unitOf(challenge.metric)

  const share = async () => {
    const text = `Te reto en Myfinance: "${challenge.name}". Entra a Más → Retos → Tengo un código: ${prettyJoin(challenge.joinCode)}`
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
    <Sheet title={challenge.name} onClose={onClose}>
      <p className="text-xs text-muted">
        {METRICS.find((m) => m.id === challenge.metric)?.label} · del {dateFmt.format(challenge.startAt)} al {dateFmt.format(challenge.endAt)} · {over ? 'terminó' : 'en curso'}
      </p>

      <h3 className="mt-4 flex items-center gap-2 font-display text-sm font-bold">
        <Trophy size={15} className="text-warn" /> Ranking
      </h3>
      <ol className="mt-2 divide-y divide-line">
        {scores.map((s, i) => {
          const prof = PROFESSIONS.find((p) => p.id === s.profession)
          return (
            <li key={s.uid} className={`flex items-center gap-3 py-2.5 ${s.uid === session.uid ? 'font-semibold' : ''}`}>
              <span className="w-6 text-center text-base">{i < 3 ? medal(i) : <span className="tabular text-xs text-muted">{i + 1}</span>}</span>
              <UserAvatar config={{ ...DEFAULT_AVATAR, profession: prof?.id ?? 'casual' }} size={34} level={s.level ?? 1} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">
                  {s.name}
                  {s.uid === session.uid ? ' (tú)' : ''}
                </span>
                <span className="block text-[10px] font-normal text-muted">
                  {prof?.label ?? 'Otro'} · nivel {s.level ?? 1}
                </span>
              </span>
              <span className="tabular text-sm font-bold text-brand-soft">
                {s.value}
                {unit === '%' ? '%' : ` ${unit === 'días' ? 'd' : 'd'}`}
              </span>
              {s.uid !== session.uid && (
                <Link to={`/mas/mundo/visita/${s.uid}`} onClick={onClose} className="flex min-h-11 items-center rounded-full bg-elevated px-3 text-[11px] font-semibold" aria-label={`Visitar el mundo de ${s.name}`}>
                  Visitar
                </Link>
              )}
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-[11px] text-muted">Cada quien actualiza su número desde su teléfono al abrir la app.</p>

      {!over && (
        <button onClick={() => void share()} className="mt-4 flex w-full items-center justify-between rounded-2xl border border-dashed border-line bg-elevated px-4 py-3 text-left">
          <span>
            <span className="block text-[11px] text-muted">Código para invitar</span>
            <span className="tabular block font-display text-xl font-bold tracking-widest">{prettyJoin(challenge.joinCode)}</span>
          </span>
          {copied ? <Check size={18} className="text-income" /> : <Copy size={18} className="text-muted" />}
        </button>
      )}

      {confirm ? (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
          <span className="flex-1">{isOwner ? '¿Borrar el reto para todos?' : '¿Salirte del reto?'}</span>
          <button onClick={() => setConfirm(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
            No
          </button>
          <button
            onClick={async () => {
              if (isOwner) await deleteChallenge(session.uid, challenge)
              else await leaveChallenge(session.uid, cid)
              onClose()
            }}
            className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
          >
            Sí
          </button>
        </div>
      ) : (
        <button onClick={() => setConfirm(true)} className="mt-5 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
          <LogOut size={13} /> {isOwner ? 'Borrar este reto (para todos)' : 'Salirme de este reto'}
        </button>
      )}
    </Sheet>
  )
}
