import { collection, deleteDoc, doc, onSnapshot, setDoc, type Timestamp } from 'firebase/firestore'
import { Check, Copy, Gift, KeyRound, Lock, MessageSquareHeart, ShieldCheck, Share2, Trash2, Trophy, UserMinus, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AdminMail } from '../components/AdminMail'
import { AdminTeam } from '../components/AdminTeam'
import { AdminNews } from '../components/AdminNews'
import { AdminListen } from '../components/AdminListen'
import { AllyReport } from '../components/AllyReport'
import { AdminUsage } from '../components/AdminUsage'
import { AdminActivity } from '../components/AdminActivity'
import { hourLabel, userUsage } from '../lib/usageReport'
import { summarizeSurvey, type SurveyRow } from '../lib/survey'
import { benchmarkRef, buildBenchmark } from '../lib/benchmark'
import { Avatar } from '../components/Character'
import { Sheet } from '../components/Sheet'
import { useAuth } from '../lib/auth'
import type { Stats } from '../lib/cloud'
import { markSent, type Preorder } from '../lib/coinPreorder'
import { fs } from '../lib/firebase'
import { createInvite, deleteInvite, invitesCol, prettyCode, removeMember, saveSpots, type Spots } from '../lib/members'
import { formatCop } from '../lib/format'

interface UserDoc {
  displayName?: string
  email?: string
  shareStats?: boolean
  createdAt?: Timestamp | null
  lastSeen?: Timestamp | null
}

interface InviteDoc {
  code: string
  usedBy?: string | null
  usedByName?: string
  createdAt?: Timestamp | null
}

interface WaitRow {
  id: string
  name: string
  email: string
  createdAt?: Timestamp | null
}

interface Row extends UserDoc {
  uid: string
  stats?: Stats
}

const short = (n: number) => (Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : Math.abs(n) >= 1000 ? `${Math.round(n / 1000)}k` : String(n))

function ago(ts?: Timestamp | null) {
  if (!ts) return 'sin actividad'
  const min = Math.round((Date.now() - ts.toMillis()) / 60_000)
  if (min < 2) return 'ahora mismo'
  if (min < 60) return `hace ${min} min`
  if (min < 60 * 24) return `hace ${Math.round(min / 60)} h`
  return `hace ${Math.round(min / 1440)} d`
}

const tooltipStyle = { background: 'var(--color-surface)', color: 'var(--color-ink)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 12 }

export function Admin() {
  const { isAdmin, isOwnerAdmin, user } = useAuth()
  const [users, setUsers] = useState<(UserDoc & { uid: string })[] | null>(null)
  const [stats, setStats] = useState<Map<string, Stats>>(new Map())
  const [error, setError] = useState('')
  const [open, setOpen] = useState<Row | null>(null)
  const [invites, setInvites] = useState<InviteDoc[]>([])
  const [spots, setSpotsState] = useState<Spots | null | undefined>(undefined)
  const [memberCount, setMemberCount] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<SurveyRow[]>([])
  const [waitlist, setWaitlist] = useState<WaitRow[]>([])

  useEffect(() => {
    if (!isAdmin) return
    const onErr = () => setError('No se pudieron leer los datos. Revisa tu conexión y que tu correo esté verificado.')
    const u1 = onSnapshot(collection(fs, 'users'), (s) => setUsers(s.docs.map((d) => ({ uid: d.id, ...(d.data() as UserDoc) }))), onErr)
    const u2 = onSnapshot(collection(fs, 'stats'), (s) => setStats(new Map(s.docs.map((d) => [d.id, d.data() as Stats]))), onErr)
    const u3 = onSnapshot(invitesCol(), (s) => setInvites(s.docs.map((d) => ({ code: d.id, ...(d.data() as Omit<InviteDoc, 'code'>) })).sort((a, z) => (z.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))), onErr)
    const u4 = onSnapshot(collection(fs, 'feedback'), (s) => setFeedback(s.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<SurveyRow, 'uid'>) }))), onErr)
    const u5 = onSnapshot(collection(fs, 'waitlist'), (s) => setWaitlist(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WaitRow, 'id'>) })).sort((a, z) => (z.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))), onErr)
    const u6 = onSnapshot(
      doc(fs, 'config', 'spots'),
      (s) => setSpotsState(s.exists() ? { max: Number(s.data().max) || 0, used: Number(s.data().used) || 0, open: s.data().open === true } : null),
      onErr,
    )
    const u7 = onSnapshot(collection(fs, 'members'), (s) => setMemberCount(s.size), onErr)
    return () => {
      u1()
      u2()
      u3()
      u4()
      u5()
      u6()
      u7()
    }
  }, [isAdmin])

  // Los cupos se activan y se mantienen solos: el contador siempre coincide con las personas que hay dentro
  useEffect(() => {
    if (!isAdmin || spots === undefined || memberCount === null) return
    if (spots === null) void saveSpots({ max: 30, used: memberCount, open: true })
    else if (spots.used !== memberCount) void saveSpots({ used: memberCount })
  }, [isAdmin, spots, memberCount])

  const rows = useMemo<Row[]>(() => (users ?? []).map((u) => ({ ...u, stats: u.shareStats ? stats.get(u.uid) : undefined })).sort((a, z) => (z.stats?.net ?? -1) - (a.stats?.net ?? -1)), [users, stats])
  const sharing = rows.filter((r) => r.stats)

  // El comparativo del grupo se publica solo (anónimo y solo con 5+ personas) para que todos se comparen
  const lastBench = useRef('')
  const bench = buildBenchmark(sharing.map((r) => ({ s: r.stats!, seen: r.lastSeen?.toMillis() ?? null })))
  const benchKey = JSON.stringify(bench)
  useEffect(() => {
    if (!isAdmin || !users || lastBench.current === benchKey) return
    lastBench.current = benchKey
    if (bench) void setDoc(benchmarkRef(), { ...bench, updatedAt: Date.now() }).catch(() => undefined)
    else void deleteDoc(benchmarkRef()).catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, users, benchKey])

  const totals = useMemo(() => {
    const rates = sharing.map((r) => r.stats!.savingsRate).filter((v): v is number => v !== null)
    return {
      net: sharing.reduce((s, r) => s + r.stats!.net, 0),
      avgRate: rates.length ? Math.round(rates.reduce((s, v) => s + v, 0) / rates.length) : null,
    }
  }, [sharing])

  // Patrimonio combinado en el tiempo: cada amigo mantiene su último valor conocido
  const combined = useMemo(() => {
    const dates = [...new Set(sharing.flatMap((r) => r.stats!.history.map((h) => h.d)))].sort()
    return dates.map((d) => ({
      d: d.slice(5),
      total: sharing.reduce((s, r) => {
        const upto = r.stats!.history.filter((h) => h.d <= d)
        return s + (upto.length ? upto[upto.length - 1].net : 0)
      }, 0),
    }))
  }, [sharing])

  const ranking = [...sharing].filter((r) => r.stats!.savingsRate !== null).sort((a, z) => z.stats!.savingsRate! - a.stats!.savingsRate!).slice(0, 5)
  const chartData = sharing.map((r) => ({ name: (r.displayName ?? r.email ?? '?').split(' ')[0], net: r.stats!.net, ingresos: r.stats!.monthIncome, gastos: r.stats!.monthExpense }))

  if (!user) return null
  if (!isAdmin) return <Navigate to="/" replace />

  return (
    <div className="space-y-5">
      <header className="rise flex items-center gap-3">
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold">Panel de admin</h1>
          <p className="flex items-center gap-1 text-xs text-muted">
            <ShieldCheck size={13} className="text-income" /> Solo tú ves esto
          </p>
        </div>
        <Avatar name="don-preston" size={44} />
      </header>

      {error && (
        <p role="alert" className="rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm text-expense">
          {error}
        </p>
      )}

      {!users ? (
        <div className="skeleton h-40" />
      ) : (
        <>
          <section className="rise grid grid-cols-2 gap-3">
            <Tile label="Amigos registrados" value={String(rows.length)} icon={<Users size={14} />} />
            <Tile label="Comparten cifras" value={`${sharing.length} de ${rows.length}`} icon={<Share2 size={14} />} />
            <Tile label="Patrimonio sumado" value={formatCop(totals.net)} />
            <Tile label="Ahorro promedio del mes" value={totals.avgRate === null ? '—' : `${totals.avgRate}%`} />
          </section>

          <SpotsCard spots={spots ?? null} />

          <AllyReport rows={sharing.map((r) => ({ s: r.stats!, seen: r.lastSeen?.toMillis() ?? null }))} survey={summarizeSurvey(feedback)} />

          <AdminActivity rows={rows.map((r) => ({ name: r.displayName ?? r.email ?? '?', createdAt: r.createdAt?.toMillis() ?? null, lastSeen: r.lastSeen?.toMillis() ?? null }))} />

          <AdminUsage rows={sharing.filter((r) => r.stats!.usage).map((r) => ({ name: r.displayName ?? r.email ?? '?', usage: r.stats!.usage!, seen: r.lastSeen?.toMillis() ?? null }))} />

          <AdminListen />

          <PilotSection feedback={feedback} waitlist={waitlist} />

          <CoinPreordersSection />

          <InvitesSection invites={invites} adminUid={user.uid} />
          {isOwnerAdmin && user.email && <AdminTeam ownerEmail={user.email} />}
          <AdminNews />
          <AdminMail />

          {sharing.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Aún nadie comparte cifras. Cuando tus amigos entren y acepten compartir, verás aquí sus estadísticas.</p>
          ) : (
            <>
              <section className="rise rounded-3xl border border-line bg-surface p-4">
                <h2 className="font-display text-base font-bold">Patrimonio por amigo</h2>
                <div className="mt-3" style={{ height: Math.max(120, chartData.length * 38) }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 8 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={70} axisLine={false} tickLine={false} tick={{ fill: 'var(--color-ink)', fontSize: 12 }} />
                      <Tooltip cursor={{ fill: 'rgb(106 150 210 / 0.14)' }} contentStyle={tooltipStyle} formatter={(v) => formatCop(Number(v))} />
                      <Bar dataKey="net" name="Patrimonio" fill="var(--color-brand)" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="rise rounded-3xl border border-line bg-surface p-4">
                <h2 className="font-display text-base font-bold">Ingresos vs gastos del mes</h2>
                <div className="mt-3 h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ left: -10, right: 4 }}>
                      <CartesianGrid vertical={false} stroke="var(--color-line)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tickFormatter={short} tick={{ fill: 'var(--color-muted)', fontSize: 10 }} />
                      <Tooltip cursor={{ fill: 'rgb(106 150 210 / 0.14)' }} contentStyle={tooltipStyle} formatter={(v) => formatCop(Number(v))} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="ingresos" name="Ingresos" fill="var(--color-income)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="gastos" name="Gastos" fill="var(--color-expense)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {combined.length > 1 && (
                <section className="rise rounded-3xl border border-line bg-surface p-4">
                  <h2 className="font-display text-base font-bold">Patrimonio combinado en el tiempo</h2>
                  <div className="mt-3 h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={combined} margin={{ left: 4, right: 4 }}>
                        <defs>
                          <linearGradient id="adm" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-brand)" stopOpacity={0.5} />
                            <stop offset="100%" stopColor="var(--color-brand)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="d" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 10 }} />
                        <YAxis hide domain={['dataMin', 'dataMax']} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCop(Number(v))} />
                        <Area type="monotone" dataKey="total" name="Total" stroke="var(--color-brand)" strokeWidth={2} fill="url(#adm)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              )}

              {ranking.length > 0 && (
                <section className="rise rounded-3xl border border-line bg-surface p-4">
                  <h2 className="flex items-center gap-2 font-display text-base font-bold">
                    <Trophy size={16} className="text-warn" /> Quién más ahorra este mes
                  </h2>
                  <ol className="mt-2 divide-y divide-line">
                    {ranking.map((r, i) => (
                      <li key={r.uid} className="flex items-center justify-between py-2 text-sm">
                        <span>
                          <span className="tabular mr-2 text-muted">{i + 1}.</span>
                          {r.displayName ?? r.email}
                        </span>
                        <span className={`tabular font-semibold ${r.stats!.savingsRate! >= 0 ? 'text-income' : 'text-expense'}`}>{r.stats!.savingsRate}%</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}

          <section className="rise space-y-2">
            <h2 className="font-display text-base font-bold">Todos los amigos</h2>
            {rows.map((r) => (
              <button key={r.uid} onClick={() => setOpen(r)} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left active:bg-elevated">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-elevated font-display font-bold text-brand-soft">{(r.displayName ?? r.email ?? '?').charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{r.displayName ?? r.email}</span>
                  <span className="block text-[11px] text-muted">Activo {ago(r.lastSeen)}</span>
                </span>
                {r.stats ? (
                  <span className="tabular text-right text-sm font-semibold">{formatCop(r.stats.net)}</span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full bg-elevated px-2.5 py-1 text-[11px] text-muted">
                    <Lock size={11} /> {r.shareStats ? 'Sin cifras aún' : 'Privado'}
                  </span>
                )}
              </button>
            ))}
          </section>
        </>
      )}

      {open && <FriendSheet row={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** Cupos del piloto: entrada automática mientras queden lugares. */
function SpotsCard({ spots }: { spots: Spots | null }) {
  const [max, setMax] = useState('')
  const [copied, setCopied] = useState(false)
  if (!spots) return null
  const left = Math.max(0, spots.max - spots.used)
  const pct = spots.max > 0 ? Math.min(100, Math.round((spots.used / spots.max) * 100)) : 0
  const newMax = Number(max.replace(/\D/g, '') || 0)

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Users size={16} className="text-brand-soft" /> Cupos del piloto
      </h2>
      <p className="tabular mt-2 font-display text-2xl font-bold">
        {spots.used} <span className="text-base font-medium text-muted">de {spots.max} · quedan {left}</span>
      </p>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-[width] duration-500 ${left === 0 ? 'bg-warn' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>

      <button role="switch" aria-checked={spots.open} onClick={() => void saveSpots({ open: !spots.open })} className="mt-4 flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-left text-sm font-semibold">
        <span>
          Entrada automática
          <span className="block text-[11px] font-normal text-muted">{spots.open ? 'Quien se registre con el enlace entra solo (con correo verificado).' : 'Cerrada: solo entran con código de invitación.'}</span>
        </span>
        <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${spots.open ? 'bg-income' : 'bg-line'}`}>
          <span className={`size-5 rounded-full bg-white transition-transform ${spots.open ? 'translate-x-5' : ''}`} />
        </span>
      </button>

      <div className="mt-3 flex gap-2">
        <input value={max} onChange={(e) => setMax(e.target.value.slice(0, 4))} inputMode="numeric" placeholder={`Cupos totales (hoy ${spots.max})`} aria-label="Cupos totales" className="tabular min-w-0 flex-1 rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />
        <button
          onClick={async () => {
            await saveSpots({ max: newMax })
            setMax('')
          }}
          disabled={newMax < 1 || newMax === spots.max}
          className="rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:bg-elevated disabled:text-muted"
        >
          Cambiar
        </button>
      </div>

      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText('https://myfinance-gr23.web.app')
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
          } catch {
            /* sin permiso para copiar */
          }
        }}
        className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-brand-soft"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />} Copiar el enlace para compartir
      </button>
      <p className="mt-1 text-[11px] text-muted">Cuando se llenen, los nuevos pasan solos a la lista de espera. Si quitas a alguien, su cupo se libera.</p>
    </section>
  )
}

/** Respuestas de la encuesta del piloto y la lista de espera. */
function PilotSection({ feedback, waitlist }: { feedback: SurveyRow[]; waitlist: WaitRow[] }) {
  const [copied, setCopied] = useState(false)
  const wishes = feedback.filter((f) => f.wish)
  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <MessageSquareHeart size={16} className="text-brand-soft" /> Piloto: encuesta y lista de espera
      </h2>

      <h3 className="mt-3 text-[11px] font-semibold tracking-wider text-muted">ENCUESTA ({feedback.length} RESPUESTAS)</h3>
      {feedback.length === 0 ? (
        <p className="mt-1 text-xs text-muted">A las 3 semanas de uso, cada amigo ve una encuesta corta. Las respuestas aparecen aquí.</p>
      ) : (
        <>
          <p className="mt-1 text-sm">
            Cambió su forma de manejar la plata: <b>{summarizeSurvey(feedback).avgChanged}/5</b> · Utilidad: <b>{summarizeSurvey(feedback).avgUseful}/5</b>
          </p>
          {wishes.length > 0 && (
            <ul className="mt-2 space-y-2">
              {wishes.slice(0, 8).map((f) => (
                <li key={f.uid} className="rounded-xl bg-elevated p-2.5 text-xs">
                  <b>{f.name}:</b> {f.wish}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <h3 className="mt-4 text-[11px] font-semibold tracking-wider text-muted">LISTA DE ESPERA ({waitlist.length})</h3>
      {waitlist.length === 0 ? (
        <p className="mt-1 text-xs text-muted">Quien no tenga código puede apuntarse desde la pantalla de entrada.</p>
      ) : (
        <>
          <ul className="mt-1 divide-y divide-line text-sm">
            {waitlist.slice(0, 10).map((w) => (
              <li key={w.id} className="flex justify-between gap-3 py-1.5">
                <span className="truncate">{w.name}</span>
                <span className="truncate text-xs text-muted">{w.email}</span>
              </li>
            ))}
          </ul>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(waitlist.map((w) => w.email).join(', '))
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              } catch {
                /* sin permiso para copiar */
              }
            }}
            className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-brand-soft"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />} Copiar todos los correos
          </button>
        </>
      )}
    </section>
  )
}

/** Preórdenes de las monedas de regalo: copia la dirección, envía desde tu wallet y marca como enviada. */
function CoinPreordersSection() {
  const [rows, setRows] = useState<Preorder[]>([])
  const [copied, setCopied] = useState('')
  useEffect(() => onSnapshot(collection(fs, 'coinPreorders'), (s) => setRows(s.docs.map((d) => d.data() as Preorder).sort((a, z) => (a.createdAt?.toMillis() ?? 0) - (z.createdAt?.toMillis() ?? 0))), () => undefined), [])
  const pending = rows.filter((r) => r.status === 'pending')
  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Gift size={16} className="text-brand-soft" /> Monedas de regalo: preórdenes ({pending.length} pendientes de {rows.length})
      </h2>
      {rows.length === 0 ? (
        <p className="mt-1 text-xs text-muted">Cuando un fundador desbloquee sus monedas, aparece aquí con su billetera.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line text-sm">
          {rows.map((r) => (
            <li key={r.uid} className="space-y-1 py-2">
              <div className="flex justify-between gap-3">
                <span className="truncate font-semibold">{r.name}</span>
                <span className={`text-xs ${r.status === 'sent' ? 'text-income' : 'text-warn'}`}>{r.status === 'sent' ? 'enviada' : `${r.amount} monedas pendientes`}</span>
              </div>
              <p className="break-all font-mono text-[11px] text-muted">{r.address}</p>
              <div className="flex gap-4 text-xs font-semibold text-brand-soft">
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(r.address)
                      setCopied(r.uid)
                      setTimeout(() => setCopied(''), 1500)
                    } catch {
                      /* sin permiso para copiar */
                    }
                  }}
                  className="flex items-center gap-1"
                >
                  {copied === r.uid ? <Check size={12} /> : <Copy size={12} />} Copiar dirección
                </button>
                {r.status === 'pending' && (
                  <button
                    onClick={() => {
                      if (confirm(`¿Ya le enviaste las ${r.amount} monedas a ${r.name}?`)) void markSent(r.uid, prompt('Hash de la transacción (opcional)')?.trim() || undefined)
                    }}
                  >
                    Marcar enviada
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function InvitesSection({ invites, adminUid }: { invites: InviteDoc[]; adminUid: string }) {
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')
  const open = invites.filter((i) => !i.usedBy)

  const message = (code: string) => `Entra a Myfinance desde Safari: https://myfinance-gr23.web.app y usa este código de invitación (un solo uso): ${prettyCode(code)}`

  const share = async (code: string) => {
    try {
      if (navigator.share) await navigator.share({ title: 'Myfinance', text: message(code) })
      else {
        await navigator.clipboard.writeText(message(code))
        setCopied(code)
        setTimeout(() => setCopied(''), 1500)
      }
    } catch {
      /* canceló */
    }
  }

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <KeyRound size={16} className="text-brand-soft" /> Invitaciones
        </h2>
        <button
          onClick={async () => {
            setBusy(true)
            try {
              const code = await createInvite(adminUid)
              await share(code)
            } finally {
              setBusy(false)
            }
          }}
          disabled={busy}
          className="flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white active:scale-95 disabled:opacity-60"
        >
          <Share2 size={13} /> Nueva invitación
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">Cada código sirve una sola vez. Quien no tenga uno no puede entrar. Tienes {open.length} sin usar.</p>
      {invites.length > 0 && (
        <ul className="mt-3 divide-y divide-line">
          {invites.slice(0, 12).map((i) => (
            <li key={i.code} className="flex items-center gap-2 py-2 text-sm">
              <span className={`tabular font-display font-bold tracking-wider ${i.usedBy ? 'text-muted line-through' : ''}`}>{prettyCode(i.code)}</span>
              <span className="min-w-0 flex-1 truncate text-right text-[11px] text-muted">{i.usedBy ? `Usado por ${i.usedByName ?? 'alguien'}` : 'Sin usar'}</span>
              {!i.usedBy && (
                <>
                  <button aria-label="Compartir código" onClick={() => void share(i.code)} className="flex size-8 items-center justify-center rounded-full bg-elevated">
                    {copied === i.code ? <Check size={14} className="text-income" /> : <Copy size={14} />}
                  </button>
                  <button aria-label="Borrar código" onClick={() => void deleteInvite(i.code)} className="flex size-8 items-center justify-center rounded-full bg-elevated text-muted">
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Tile({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="flex items-center gap-1 text-[11px] text-muted">
        {icon}
        {label}
      </p>
      <p className="tabular mt-1 font-display text-xl font-bold">{value}</p>
    </div>
  )
}

function FriendSheet({ row, onClose }: { row: Row; onClose: () => void }) {
  const s = row.stats
  const [confirm, setConfirm] = useState(false)
  const line = (label: string, value: string, color = '') => (
    <div className="flex justify-between py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular font-semibold ${color}`}>{value}</dd>
    </div>
  )
  return (
    <Sheet title={row.displayName ?? row.email ?? 'Amigo'} onClose={onClose}>
      <p className="text-xs text-muted">
        {row.email} · activo {ago(row.lastSeen)}
      </p>
      {!s ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-elevated p-4 text-sm text-muted">
          <Lock size={16} /> {row.shareStats ? 'Aún no ha sincronizado sus cifras.' : 'Esta persona decidió mantener sus cifras privadas.'}
        </p>
      ) : (
        <dl className="mt-3 divide-y divide-line">
          {line('Patrimonio', formatCop(s.net))}
          {line('Disponible', formatCop(s.liquid))}
          {line('Invertido', formatCop(s.invested))}
          {line('Plata prestada', formatCop(s.lent))}
          {line('Ingresos del mes', formatCop(s.monthIncome), 'text-income')}
          {line('Gastos del mes', formatCop(s.monthExpense), 'text-expense')}
          {line('Ahorro del mes', s.savingsRate === null ? '—' : `${s.savingsRate}%`)}
          {line('Ventas del mes', formatCop(s.salesMonth))}
          {line('Ganancia de negocios', formatCop(s.profitMonth))}
          {line('Metas', s.goalsPct === null ? '—' : `${s.goalsPct}% (${s.goalsDone} cumplidas)`)}
          {line('Movimientos (30 días)', String(s.movements30))}
          {s.level !== undefined && line('Nivel · racha', `${s.level} · ${s.streak ?? 0} d`)}
          {s.coachScore !== undefined && line('Salud financiera', `${s.coachScore}/100`)}
          {s.usage &&
            (() => {
              const u = userUsage({ name: '', usage: s.usage, seen: row.lastSeen?.toMillis() ?? null })
              return (
                <>
                  {line('Tiempo en la app', `${u.perDay7} min/día`)}
                  {line('Entradas (7 días)', String(u.sessions7))}
                  {line('Hora de más uso', u.peakHour === null ? '—' : hourLabel(u.peakHour))}
                  {line('Riesgo de alejarse', u.risk, u.risk === 'alto' ? 'text-expense' : u.risk === 'medio' ? 'text-warn' : 'text-income')}
                </>
              )
            })()}
        </dl>
      )}
      {confirm ? (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
          <span className="flex-1">¿Quitarle el acceso a la app?</span>
          <button onClick={() => setConfirm(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
            No
          </button>
          <button
            onClick={async () => {
              await removeMember(row.uid)
              onClose()
            }}
            className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
          >
            Quitar
          </button>
        </div>
      ) : (
        <button onClick={() => setConfirm(true)} className="mt-4 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
          <UserMinus size={13} /> Quitar acceso
        </button>
      )}
    </Sheet>
  )
}
