import { Cloud, Coins, Download, Eye, LogOut, MailCheck, MapPin, RefreshCw, Share, ShieldCheck, SlidersHorizontal, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { InstallCard } from '../components/InstallCard'
import { LegalLink } from '../components/LegalSheet'
import { deleteAccount, deleteAccountMessage, usesGoogle } from '../lib/account'
import { SyncDiagnostics } from '../components/SyncDiagnostics'
import { PushCard } from '../components/PushCard'
import { WidgetCard } from '../components/WidgetCard'
import { setFeel, useFeel } from '../lib/feel'
import { setTheme, useTheme, type ThemePref } from '../lib/theme'
import { setTextSize, TEXT_SIZES, useTextSize } from '../lib/textSize'
import { SecuritySettings } from '../components/SecuritySettings'
import { Sheet } from '../components/Sheet'
import { useAuth } from '../lib/auth'
import { exportData, importData, resetData } from '../lib/backup'
import { PROFESSIONS } from '../lib/avatar'
import { CYCLES, INCOME_KINDS } from '../lib/income'
import { hasHabitConsent, setHabitConsent } from '../lib/consent'
import { computeStats, deleteCloudData, dismissConflictCopy, hasConflictCopy, pushBackup, restoreConflictCopy, useSyncStatus, type SharedStats } from '../lib/cloud'
import { formatCop } from '../lib/format'
import { FEATURES, PRESETS, setFeatures, toggleFeature, useFeatures } from '../lib/features'
import { geoPref, setGeoPref } from '../lib/geo'
import { fxAgo, refreshRate, setFxAuto, useFx } from '../lib/rates'
import { useSession } from '../lib/session'

const STAT_LABELS: Record<string, string> = {
  net: 'Patrimonio',
  liquid: 'Disponible',
  invested: 'Invertido',
  lent: 'Plata prestada',
  monthIncome: 'Ingresos del mes',
  monthExpense: 'Gastos del mes',
  savingsRate: 'Ahorro del mes (%)',
  salesMonth: 'Ventas del mes',
  profitMonth: 'Ganancia de negocios',
  movements30: 'Movimientos (30 días)',
  goalsPct: 'Avance de metas (%)',
  goalsDone: 'Metas cumplidas',
  openCredits: 'Fiados abiertos',
  level: 'Nivel en la app',
  streak: 'Racha (días seguidos)',
  activeDays30: 'Días que anotaste (30 días)',
  coachScore: 'Salud de tu plata (0 a 100)',
  incomeKind: 'Cómo te entra la plata (tipo)',
  incomeCycle: 'Cada cuánto te llega',
  profession: 'Ocupación (la de tu avatar)',
  rateHistory: 'Ahorro de meses anteriores',
}

const PERCENT_KEYS = new Set(['savingsRate', 'goalsPct'])
const COUNT_KEYS = new Set(['movements30', 'goalsDone', 'openCredits', 'level', 'streak', 'activeDays30', 'coachScore'])

function formatStat(key: string, v: unknown) {
  if (v === null || v === undefined) return '—'
  if (PERCENT_KEYS.has(key)) return `${v}%`
  if (COUNT_KEYS.has(key)) return String(v)
  if (key === 'incomeKind') return INCOME_KINDS.find((k) => k.id === v)?.label ?? String(v)
  if (key === 'incomeCycle') return CYCLES.find((c) => c.id === v)?.label ?? String(v)
  if (key === 'profession') return PROFESSIONS.find((p) => p.id === v)?.label ?? 'Otro'
  if (key === 'rateHistory' && Array.isArray(v)) return v.length ? v.map((r: { m: string; rate: number }) => `${r.m.slice(5)}: ${r.rate}%`).join(' · ') : '—'
  return typeof v === 'number' ? formatCop(v) : String(v)
}

function agoLabel(ts: number | null) {
  if (!ts) return ''
  const min = Math.round((Date.now() - ts) / 60_000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return `hace ${min} min`
  return `hace ${Math.round(min / 60)} h`
}

/** Pide un "sí" explícito antes de una acción que no se puede deshacer. */
function Confirm({ text, yes, onNo, onYes, tone = 'danger' }: { text: string; yes: string; onNo: () => void; onYes: () => void; tone?: 'danger' | 'neutral' }) {
  return (
    <div className={`mt-3 flex items-center gap-2 rounded-2xl border p-3 text-sm ${tone === 'danger' ? 'border-expense/40 bg-expense/10' : 'border-line bg-elevated'}`}>
      <span className="flex-1">{text}</span>
      <button onClick={onNo} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
        No
      </button>
      <button onClick={onYes} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${tone === 'danger' ? 'bg-expense text-bg' : 'bg-brand text-white'}`}>
        {yes}
      </button>
    </div>
  )
}

export function Settings() {
  const { signOut, isAdmin } = useAuth()
  const session = useSession()
  const sync = useSyncStatus()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, setPending] = useState<'reset' | 'signout' | 'wipe' | null>(null)
  const [preview, setPreview] = useState<SharedStats | null>(null)
  const [habit, setHabit] = useState(hasHabitConsent)
  const [conflict, setConflict] = useState(() => hasConflictCopy(session.uid))
  const fileRef = useRef<HTMLInputElement>(null)
  const fx = useFx()
  const { on: feat } = useFeatures()
  const [geo, setGeo] = useState(geoPref)

  const syncText =
    sync.state === 'syncing'
      ? 'Sincronizando…'
      : sync.state === 'offline'
        ? 'Sin internet: se sincroniza al volver'
        : sync.state === 'error'
          ? (sync.message ?? 'No se pudo sincronizar')
          : sync.last
            ? `${sync.message?.startsWith('Actualizado') ? `${sync.message} · ` : 'Sincronizado en vivo · '}${agoLabel(sync.last)}`
            : 'Esperando la primera sincronización'

  const onFile = async (file?: File) => {
    if (!file) return
    try {
      await importData(file)
      setMessage({ ok: true, text: 'Respaldo cargado. Tus datos ya son los del archivo.' })
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'No se pudo cargar el respaldo.' })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const addHabit = async () => {
    setHabitConsent(true)
    setHabit(true)
    try {
      await pushBackup(session.uid, session.name, session.email, session.share)
      setMessage({ ok: true, text: '¡Gracias! Ahora también sumas tu nivel, tu racha y tu ocupación.' })
    } catch {
      setMessage({ ok: false, text: 'No se pudo guardar. Revisa tu conexión.' })
    }
  }

  const toggleShare = async () => {
    const next = !session.share
    try {
      setHabitConsent(next)
      setHabit(next)
      await session.setShare(next)
      setMessage({ ok: true, text: next ? 'Listo: ahora sumas tus cifras al grupo. ¡Gracias por la mano!' : 'Listo: ya no se suman tus cifras al grupo.' })
    } catch {
      setMessage({ ok: false, text: 'No se pudo cambiar. Revisa tu conexión.' })
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-elevated font-display text-lg font-bold text-brand-soft">{session.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-bold">{session.name}</p>
            <p className="truncate text-xs text-muted">{session.email}</p>
          </div>
        </div>
        <p role="status" className={`mt-3 flex items-center gap-1.5 text-xs ${sync.state === 'error' ? 'text-expense' : 'text-muted'}`}>
          <Cloud size={13} /> {syncText}
        </p>
        {conflict && (
          <div role="status" className="mt-3 rounded-2xl border border-warn/40 bg-warn/10 p-3 text-xs">
            <p className="text-warn">Este dispositivo se actualizó con cambios hechos en otro. Antes guardamos una copia de lo que tenías aquí.</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={async () => {
                  try {
                    await restoreConflictCopy(session.uid)
                    setConflict(false)
                    setMessage({ ok: true, text: 'Recuperé lo que tenías antes. Se está subiendo a tu nube.' })
                  } catch {
                    setMessage({ ok: false, text: 'No pude recuperar esa copia. Revisa tu conexión.' })
                  }
                }}
                className="rounded-lg bg-warn px-3 py-1.5 font-bold text-bg"
              >
                Recuperar lo de antes
              </button>
              <button
                onClick={() => {
                  dismissConflictCopy(session.uid)
                  setConflict(false)
                }}
                className="rounded-lg bg-elevated px-3 py-1.5 font-semibold"
              >
                Está bien así
              </button>
            </div>
          </div>
        )}
        {isAdmin && (
          <Link to="/admin" className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-brand py-3 font-display text-sm font-bold text-white">
            <ShieldCheck size={16} /> Panel de admin
          </Link>
        )}
        {pending === 'signout' ? (
          <Confirm
            tone="neutral"
            text="¿Cerrar sesión?"
            yes="Salir"
            onNo={() => setPending(null)}
            onYes={async () => {
              await pushBackup(session.uid, session.name, session.email, session.share)
              await signOut()
            }}
          />
        ) : (
          <button onClick={() => setPending('signout')} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-elevated py-2.5 text-sm font-semibold">
            <LogOut size={15} /> Cerrar sesión
          </button>
        )}
      </section>

      <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Eye size={16} className="text-brand-soft" /> Privacidad
        </h2>
        <p className="text-xs text-muted">Tus movimientos, préstamos y notas son solo tuyos. Si quieres, puedes sumar unas cifras resumen (tu ahorro, tus metas y qué tanto usas la app) a las estadísticas del grupo. Hacia afuera salen siempre anónimas y juntas, nunca con tu nombre.</p>
        <button role="switch" aria-checked={session.share} onClick={() => void toggleShare()} className="flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-sm font-semibold">
          Sumar mis cifras al grupo
          <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${session.share ? 'bg-income' : 'bg-line'}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${session.share ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        {session.share && !habit && (
          <div className="rounded-2xl border border-brand/30 bg-brand/10 p-3">
            <p className="text-xs leading-snug text-ink/90">Novedad: ahora también puedes sumar tu <b>nivel, tu racha, tu ocupación</b> (la de tu avatar) <b>y cuánto tiempo y a qué horas usas la app</b> para ver si la app crea hábitos. Hacia afuera es siempre anónimo y junto con los demás.</p>
            <button onClick={() => void addHabit()} className="mt-2 w-full rounded-xl bg-brand py-2 text-xs font-bold text-white active:scale-[0.98]">
              Sí, sumar también
            </button>
          </div>
        )}
        <button onClick={async () => setPreview(await computeStats())} className="w-full py-1.5 text-xs text-muted underline-offset-2 hover:underline">
          Ver exactamente qué comparto
        </button>
      </section>

      <Appearance />

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <SlidersHorizontal size={16} className="text-brand-soft" /> Cómo uso Myfinance
        </h2>
        <p className="text-xs text-muted">Activa solo lo que te sirve y se oculta el resto. No se borra nada: lo que apagues lo puedes volver a encender cuando quieras.</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => setFeatures(p.on)} className="rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-medium active:scale-95">
              {p.title}
            </button>
          ))}
        </div>
        <ul className="divide-y divide-line">
          {FEATURES.map((f) => (
            <li key={f.id}>
              <button role="switch" aria-checked={feat[f.id]} onClick={() => toggleFeature(f.id)} className="flex w-full items-center gap-3 py-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{f.title}</span>
                  <span className="block text-[11px] text-muted">{f.hint}</span>
                </span>
                <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${feat[f.id] ? 'bg-income' : 'bg-line'}`}>
                  <span className={`size-5 rounded-full bg-white transition-transform ${feat[f.id] ? 'translate-x-5' : ''}`} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <InstallCard always />

      <SyncDiagnostics />

      <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
        <h2 className="h-mark font-display text-base font-bold">Avisos del celular</h2>
        <p className="text-xs text-muted">Te avisamos cuando salga una versión nueva de la app, para que siempre tengas la última.</p>
        <PushCard uid={session.uid} always />
      </section>

      <WidgetCard />

      <SecuritySettings />

      <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <MailCheck size={16} className="text-brand-soft" /> Recordatorios por correo
        </h2>
        <p className="text-xs text-muted">Hasta 3 correos al día a <b className="text-ink">{session.email}</b> (8 a. m., 2 p. m. y 8 p. m.): pendientes por atender en la mañana y, si aún no registras nada, un recordatorio en la tarde y otro en la noche. Para armarlo, se guarda en tu nube la lista de pendientes (título y detalle), que solo ve el servicio de envío.</p>
        <button
          role="switch"
          aria-checked={session.emailReminders}
          onClick={async () => {
            try {
              await session.setEmailReminders(!session.emailReminders)
              setMessage({ ok: true, text: !session.emailReminders ? 'Listo: recibirás un resumen por correo cuando haya pendientes.' : 'Listo: ya no te enviaremos correos.' })
            } catch {
              setMessage({ ok: false, text: 'No se pudo cambiar. Revisa tu conexión.' })
            }
          }}
          className="flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-sm font-semibold"
        >
          Enviarme un resumen por correo
          <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${session.emailReminders ? 'bg-income' : 'bg-line'}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${session.emailReminders ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        <p className="text-[11px] text-muted">Los correos salen cuando el administrador tenga activo el servicio de envío; mientras tanto verás tus pendientes en la campana de Inicio.</p>
      </section>

      <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Coins size={16} className="text-brand-soft" /> Precio del dólar (USDT)
        </h2>
        <p className="text-xs text-muted">Para valorar tu cuenta de Binance en pesos. Se consulta en internet (CoinGecko, o el dólar del día si falla). Puede diferir un poco del precio de Binance P2P.</p>
        <p role="status" className={`tabular rounded-2xl bg-elevated px-4 py-3 text-sm ${fx.error ? 'text-expense' : ''}`}>
          {fx.rate ? (
            <>
              1 USDT = <b>{formatCop(fx.rate)}</b> <span className="text-muted">· {fxAgo(fx.at)}{fx.source ? ` · ${fx.source}` : ''}</span>
            </>
          ) : fx.error ? (
            'No se pudo consultar el precio. Se reintenta solo.'
          ) : (
            'Aún no se ha consultado.'
          )}
        </p>
        <button role="switch" aria-checked={fx.auto} onClick={() => setFxAuto(!fx.auto)} className="flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-sm font-semibold">
          Actualizar automáticamente
          <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${fx.auto ? 'bg-income' : 'bg-line'}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${fx.auto ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        <button onClick={() => void refreshRate(true)} disabled={fx.busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-elevated py-2.5 text-sm font-semibold disabled:opacity-50">
          <RefreshCw size={15} className={fx.busy ? 'animate-spin' : ''} /> Actualizar ahora
        </button>
      </section>

      <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <MapPin size={16} className="text-brand-soft" /> Lugar de tus compras
        </h2>
        <p className="text-xs text-muted">Si lo activas, cada movimiento nuevo guarda dónde lo hiciste (el teléfono te pedirá permiso). El lugar solo lo ves tú: nunca va al admin. Lo puedes apagar en cada movimiento.</p>
        <button
          role="switch"
          aria-checked={geo}
          onClick={() => {
            setGeoPref(!geo)
            setGeo(!geo)
          }}
          className="flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-sm font-semibold"
        >
          Guardar el lugar por defecto
          <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${geo ? 'bg-income' : 'bg-line'}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${geo ? 'translate-x-5' : ''}`} />
          </span>
        </button>
      </section>

      <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
        <h2 className="h-mark font-display text-base font-bold">Respaldo en archivo</h2>
        <p className="text-xs text-muted">Además del respaldo automático en la nube, puedes bajar un archivo y guardarlo en iCloud o Drive.</p>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button onClick={() => void exportData()} className="flex items-center justify-center gap-2 rounded-2xl bg-elevated py-3 text-sm font-semibold">
            <Download size={16} /> Descargar
          </button>
          <button onClick={() => fileRef.current?.click()} className="flex items-center justify-center gap-2 rounded-2xl bg-elevated py-3 text-sm font-semibold">
            <Upload size={16} /> Cargar
          </button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      </section>

      {message && (
        <p role="status" className={`px-1 text-xs ${message.ok ? 'text-income' : 'text-expense'}`}>
          {message.text}
        </p>
      )}

      <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Share size={16} className="text-brand-soft" /> Instalar en tu iPhone
        </h2>
        <ol className="list-decimal space-y-1 pl-5 text-xs text-muted">
          <li>Abre esta página en Safari.</li>
          <li>Toca el botón Compartir (el cuadrado con la flecha).</li>
          <li>Elige "Añadir a pantalla de inicio".</li>
        </ol>
        <p className="text-[11px] text-muted">Instalada, la app funciona sin internet y iOS no borra tus datos por falta de uso.</p>
      </section>

      <section className="space-y-4 rounded-2xl border border-expense/30 bg-surface p-4">
        <div>
          <h2 className="h-mark font-display text-base font-bold">Empezar de cero</h2>
          <p className="mt-1 text-xs text-muted">Borra todos tus datos y deja Nu, Binance y Efectivo en cero. El respaldo en la nube se actualiza igual.</p>
          {pending === 'reset' ? (
            <Confirm
              text="¿Borrar TODO?"
              yes="Sí, borrar"
              onNo={() => setPending(null)}
              onYes={async () => {
                await resetData()
                setPending(null)
                setMessage({ ok: true, text: 'Listo: empiezas desde cero. Actualiza el saldo de tus cuentas en Ahorro.' })
              }}
            />
          ) : (
            <button onClick={() => setPending('reset')} className="mt-3 w-full rounded-2xl border border-expense/40 py-2.5 text-sm font-semibold text-expense">
              Borrar mis datos
            </button>
          )}
        </div>
        <div>
          <h2 className="h-mark font-display text-base font-bold">Borrar mi nube</h2>
          <p className="mt-1 text-xs text-muted">Elimina tu respaldo y tus cifras compartidas de los servidores. Lo que hay en tu teléfono no se toca.</p>
          {pending === 'wipe' ? (
            <Confirm
              text="¿Borrar tu nube?"
              yes="Sí, borrar"
              onNo={() => setPending(null)}
              onYes={async () => {
                try {
                  await deleteCloudData(session.uid, session.name, session.email)
                  // dejamos el estado de la app alineado con la nube (sin compartir ni correos)
                  await session.setShare(false)
                  await session.setEmailReminders(false)
                  setMessage({ ok: true, text: 'Tu nube quedó vacía y dejaste de compartir cifras. El próximo cambio vuelve a crear el respaldo.' })
                } catch {
                  setMessage({ ok: false, text: 'No se pudo borrar. Revisa tu conexión.' })
                }
                setPending(null)
              }}
            />
          ) : (
            <button onClick={() => setPending('wipe')} className="mt-3 w-full rounded-2xl border border-expense/40 py-2.5 text-sm font-semibold text-expense">
              Borrar mi respaldo en la nube
            </button>
          )}
        </div>
      </section>

      <DeleteAccount />

      <div className="pb-2 text-center text-[11px] text-muted">
        Myfinance · hecho con Tití y su pandilla · <LegalLink />
      </div>

      {preview && (
        <Sheet title="Lo que comparto" onClose={() => setPreview(null)}>
          <p className="text-xs text-muted">Solo si sumas tus cifras al grupo. Estos son los números exactos que se envían:</p>
          <dl className="mt-3 divide-y divide-line text-sm">
            {Object.entries(preview)
              .filter(([k]) => k !== 'updatedAt')
              .map(([k, v]) => (
                <div key={k} className="flex justify-between py-1.5">
                  <dt className="text-muted">{STAT_LABELS[k] ?? k}</dt>
                  <dd className="tabular font-semibold">{formatStat(k, v)}</dd>
                </div>
              ))}
          </dl>
          <p className="mt-3 text-[11px] text-muted">Además se guarda tu nombre, tu correo, cuándo sincronizaste por última vez y la evolución diaria de tu patrimonio.</p>
        </Sheet>
      )}
    </div>
  )
}

/** Eliminar la cuenta por completo: nube, teléfono y usuario. Pide confirmar quién eres y escribir la palabra. */
function DeleteAccount() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [word, setWord] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const google = usesGoogle(user)
  const ready = word.trim().toUpperCase() === 'BORRAR' && (google || password.length > 0)

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      await deleteAccount(password)
      window.location.assign('/')
    } catch (e) {
      setError(deleteAccountMessage(e))
      setBusy(false)
    }
  }

  return (
    <section className="space-y-2 rounded-2xl border border-expense/30 bg-surface p-4">
      <h2 className="h-mark font-display text-base font-bold">Eliminar mi cuenta</h2>
      <p className="text-xs text-muted">Borra tu cuenta, tu respaldo, tus cifras compartidas, tus avisos y todo lo que hay en este teléfono. No se puede deshacer. Si quieres conservar algo, antes descarga tu respaldo en archivo.</p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="w-full rounded-2xl border border-expense/40 py-2.5 text-sm font-semibold text-expense">
          Quiero eliminar mi cuenta
        </button>
      ) : (
        <div className="space-y-2 rounded-2xl border border-expense/40 bg-expense/10 p-3">
          <label htmlFor="del-word" className="block text-xs">
            Escribe <b>BORRAR</b> para confirmar
          </label>
          <input id="del-word" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" className="w-full rounded-xl border border-line bg-elevated px-3 py-2 text-sm outline-none focus:border-expense" />
          {google ? (
            <p className="text-[11px] text-muted">Te vamos a pedir que confirmes con tu cuenta de Google.</p>
          ) : (
            <>
              <label htmlFor="del-pass" className="block text-xs">
                Tu contraseña
              </label>
              <input id="del-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="w-full rounded-xl border border-line bg-elevated px-3 py-2 text-sm outline-none focus:border-expense" />
            </>
          )}
          {error && (
            <p role="alert" className="text-xs text-expense">
              {error}
            </p>
          )}
          <div className="flex gap-2 pt-1">
            <button onClick={() => setOpen(false)} disabled={busy} className="flex-1 rounded-xl bg-elevated py-2 text-sm font-semibold">
              Cancelar
            </button>
            <button onClick={() => void run()} disabled={!ready || busy} className="flex-1 rounded-xl bg-expense py-2 text-sm font-bold text-bg disabled:opacity-40">
              {busy ? 'Borrando…' : 'Eliminar todo'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

const THEMES: { id: ThemePref; label: string }[] = [
  { id: 'dark', label: 'Oscuro' },
  { id: 'light', label: 'Claro' },
  { id: 'auto', label: 'Automático' },
]

/** Tema de colores, vibración y sonidos. Todo es por dispositivo. */
function Appearance() {
  const theme = useTheme()
  const textSize = useTextSize()
  const feelPrefs = useFeel()
  const row = (label: string, hint: string, on: boolean, toggle: () => void) => (
    <button role="switch" aria-checked={on} onClick={toggle} className="flex w-full items-center justify-between rounded-2xl bg-elevated px-4 py-3 text-left text-sm font-semibold">
      <span>
        {label}
        <span className="block text-[11px] font-normal text-muted">{hint}</span>
      </span>
      <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-income' : 'bg-line'}`}>
        <span className={`size-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <h2 className="h-mark font-display text-base font-bold">Apariencia y sensaciones</h2>
      <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-1 rounded-2xl bg-elevated p-1">
        {THEMES.map((t) => (
          <button key={t.id} role="radio" aria-checked={theme === t.id} onClick={() => setTheme(t.id)} className={`rounded-xl py-2 text-sm font-semibold ${theme === t.id ? 'bg-brand text-white' : 'text-muted'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold">Tamaño de letra</p>
        <div role="radiogroup" aria-label="Tamaño de letra" className="grid grid-cols-3 gap-1 rounded-2xl bg-elevated p-1">
          {TEXT_SIZES.map((t) => (
            <button key={t.id} role="radio" aria-checked={textSize === t.id} onClick={() => setTextSize(t.id)} className={`min-h-11 rounded-xl py-2 text-sm font-semibold ${textSize === t.id ? 'bg-brand text-white' : 'text-muted'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {row('Vibración', 'Un toque suave al guardar y al ganar insignias', feelPrefs.haptics, () => setFeel({ haptics: !feelPrefs.haptics }))}
      {row('Sonidos', 'Una moneda al guardar y una campanita al subir de nivel', feelPrefs.sounds, () => setFeel({ sounds: !feelPrefs.sounds }))}
    </section>
  )
}
