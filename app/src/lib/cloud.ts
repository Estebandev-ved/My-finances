import { isCrypto } from './accounts'
import Dexie from 'dexie'
import { deleteDoc, doc, getDoc, onSnapshot, runTransaction, serverTimestamp, setDoc, type Timestamp, type Transaction } from 'firebase/firestore'
import { useSyncExternalStore } from 'react'
import { PREFS_EVENT, readAvatar } from './avatar'
import { buildPayload, resetData, restorePayload } from './backup'
import { db, toCop } from './db'
import { analyzeCoach } from './coach'
import { hasHabitConsent } from './consent'
import { viaApk } from './platform'
import { markCloudOk } from './lastBackup'
import { buildDigest } from './digest'
import { computeGame, exportGame, monthlyRates, pathDaysLast14, streaks } from './game'
import { usualHour } from './usualHour'
import { loadUsage, summarizeUsage, type UsageSummary } from './usage'
import { readIncome } from './income'
import { computeReminders } from './reminders'
import { fs } from './firebase'
import { bogotaIso } from './clock'
import { MAX_BACKUP_BYTES, MAX_PARTS, headRef, partRef as partDoc, readBackupJson, writeBackupDoc, type BackupHead } from './backupStore'

const DAY = 86_400_000
const UID_KEY = 'myfinance:uid'


/* ───────────── Perfil y consentimiento ───────────── */

export interface Profile {
  displayName: string
  email: string
  shareStats: boolean
  /** Recibir por correo un resumen de pendientes */
  emailReminders?: boolean
  consentAt?: Timestamp | null
  /** Última vez que abrió la app (lo escribe pushBackup); se lee ANTES de actualizarlo para el regalo de regreso */
  lastSeen?: Timestamp | null
}

const profileRef = (uid: string) => doc(fs, 'users', uid)
const statsRef = (uid: string) => doc(fs, 'stats', uid)
const backupRef = (uid: string) => headRef(fs, uid)
const partRef = (uid: string, i: number) => partDoc(fs, uid, i)
const notifyRef = (uid: string) => doc(fs, 'notify', uid)

const cacheKey = (uid: string) => `myfinance:profile:${uid}`

function readCachedProfile(uid: string): Profile | null {
  try {
    const raw = localStorage.getItem(cacheKey(uid))
    return raw ? (JSON.parse(raw) as Profile) : null
  } catch {
    return null
  }
}

function cacheProfile(uid: string, p: Profile) {
  try {
    localStorage.setItem(cacheKey(uid), JSON.stringify({ displayName: p.displayName, email: p.email, shareStats: p.shareStats, emailReminders: !!p.emailReminders, consentAt: p.consentAt ? true : null }))
  } catch {
    /* sin almacenamiento */
  }
}

/** Devuelve el perfil guardado, o null si la persona aún no ha pasado por el consentimiento. */
export async function loadProfile(uid: string): Promise<Profile | null> {
  try {
    const snap = await getDoc(profileRef(uid))
    if (!snap.exists() || !snap.data().consentAt) return null
    const p = snap.data() as Profile
    cacheProfile(uid, p)
    return p
  } catch (e) {
    const cached = readCachedProfile(uid)
    if (cached) return cached // sin internet: usamos lo último que sabíamos
    throw e
  }
}

export async function saveConsent(uid: string, name: string, email: string, share: boolean, emailReminders = false) {
  // Quien vuelve a aceptar (ya tenía perfil) conserva su fecha de registro original
  const prev = await getDoc(profileRef(uid)).catch(() => null)
  const keepCreated = !!prev?.exists() && !!prev.data().createdAt
  const p = { displayName: name, email, shareStats: share, emailReminders, ...(keepCreated ? {} : { createdAt: serverTimestamp() }), lastSeen: serverTimestamp(), consentAt: serverTimestamp(), ...(viaApk() ? { viaApk: true } : {}) }
  await setDoc(profileRef(uid), p, { merge: true })
  cacheProfile(uid, { displayName: name, email, shareStats: share, emailReminders, consentAt: null })
  // Lo esencial (el perfil) ya quedó guardado. Si alguno de estos falla, startSync lo repite al abrir la app
  if (share) await pushStats(uid, name, email).catch(() => undefined)
  if (emailReminders) await pushNotify(uid, name, email).catch(() => undefined)
}

export async function setShare(uid: string, name: string, email: string, share: boolean, emailReminders = false) {
  await setDoc(profileRef(uid), { displayName: name, email, shareStats: share, consentAt: serverTimestamp(), lastSeen: serverTimestamp() }, { merge: true })
  cacheProfile(uid, { displayName: name, email, shareStats: share, emailReminders, consentAt: null })
  if (share) await pushStats(uid, name, email)
  else await deleteDoc(statsRef(uid)).catch(() => undefined)
}

/** Borra de la nube el respaldo y las cifras compartidas. Lo que hay en tu teléfono no se toca. */
export async function deleteCloudData(uid: string, name: string, email: string) {
  await deleteDoc(backupRef(uid)).catch(() => undefined)
  for (let i = 0; i < MAX_PARTS; i++) await deleteDoc(partRef(uid, i)).catch(() => undefined)
  await deleteDoc(notifyRef(uid)).catch(() => undefined)
  await setDoc(profileRef(uid), { emailReminders: false }, { merge: true }).catch(() => undefined)
  await setShare(uid, name, email, false)
  setStatus({ state: 'idle', last: null })
}

/* ───────────── Cambio de persona en el mismo teléfono ───────────── */

/**
 * Decide qué datos locales corresponden a esta persona:
 *  - mismo usuario de siempre → no se toca nada;
 *  - primer usuario en un teléfono con datos previos → se adoptan esos datos;
 *  - otro usuario → se restaura SU respaldo de la nube, o se empieza en blanco.
 */
export async function bootstrapLocalData(uid: string): Promise<void> {
  let prev: string | null = null
  try {
    prev = localStorage.getItem(UID_KEY)
  } catch {
    /* sin almacenamiento */
  }
  if (prev === uid) return

  const hasLocal = (await db.transactions.count()) > 0 || (await db.loans.count()) > 0 || (await db.goals.count()) > 0
  const adoptLegacy = prev === null && hasLocal

  if (!adoptLegacy) {
    const snap = await getDoc(backupRef(uid)).catch(() => null)
    const json = snap?.exists() ? await readJson(uid, snap.data() as BackupDoc).catch(() => undefined) : undefined
    if (json) await restorePayload(JSON.parse(json))
    else if (prev !== null || hasLocal) await resetData()
  }
  try {
    localStorage.setItem(UID_KEY, uid)
  } catch {
    /* sin almacenamiento */
  }
}

/* ───────────── Cifras resumen (lo único que ve el admin) ───────────── */

export interface Stats {
  name: string
  email: string
  net: number
  liquid: number
  invested: number
  lent: number
  monthIncome: number
  monthExpense: number
  /** % de lo que entró este mes y no se gastó; null si no hubo ingresos */
  savingsRate: number | null
  salesMonth: number
  profitMonth: number
  movements30: number
  goalsPct: number | null
  goalsDone: number
  openCredits: number
  updatedAt: number
  /** Profesión del avatar (solo sirve para agrupar en reportes anónimos) */
  profession?: string
  level?: number
  streak?: number
  /** Días de los últimos 14 en que completó la ruta diaria */
  pathDays14?: number
  /** Días distintos con movimientos en los últimos 30 */
  activeDays30?: number
  /** Cómo le entra la plata: tipo principal y cada cuánto (para agrupar en reportes anónimos) */
  incomeKind?: string
  incomeCycle?: string
  /** Salud de la plata según el Coach (0 a 100) */
  coachScore?: number
  /** % de ahorro de los últimos meses, para ver si mejora con el tiempo */
  rateHistory?: { m: string; rate: number }[]
  /** Tiempo de uso: minutos por hora, por día de la semana y por día reciente (sin saber qué hizo) */
  usage?: UsageSummary
  history: { d: string; net: number }[]
}

export type SharedStats = Omit<Stats, 'name' | 'email' | 'history'>

/** Calcula las cifras resumen a partir de los datos locales. Nunca incluye movimientos individuales. */
export async function computeStats(): Promise<SharedStats> {
  const [accounts, loans, txs, goals, credits, pockets, debts, businesses] = await Promise.all([db.accounts.toArray(), db.loans.toArray(), db.transactions.toArray(), db.goals.toArray(), db.credits.toArray(), db.pockets.toArray(), db.debts.toArray(), db.businesses.toArray()])
  const now = Date.now()
  const game = exportGame()
  const level = computeGame({ txs, goals, pockets, lessons: game.lessons, claimed: game.claimed, now }).level
  const recent = txs.filter((t) => t.date > now - 30 * DAY && t.date <= now)
  const monthStart = new Date(now)
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)

  const liquid = accounts.filter((a) => !isCrypto(a)).reduce((s, a) => s + toCop(a), 0)
  const lent = loans.reduce((s, l) => s + l.amount, 0)
  const invested = accounts.filter(isCrypto).reduce((s, a) => s + toCop(a), 0) + lent
  const month = txs.filter((t) => t.date >= monthStart.getTime())
  const monthIncome = month.filter((t) => t.type !== 'expense').reduce((s, t) => s + t.amount, 0)
  const monthExpense = month.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const salesMonth = month.filter((t) => t.type === 'sale').reduce((s, t) => s + t.amount, 0)
  const costsMonth = month.filter((t) => t.type === 'expense' && t.category.startsWith('Insumos')).reduce((s, t) => s + t.amount, 0)
  const goalTarget = goals.reduce((s, g) => s + g.target, 0)
  const usage = hasHabitConsent() ? summarizeUsage(loadUsage(), now) : null

  return {
    net: Math.round(liquid + invested),
    liquid: Math.round(liquid),
    invested: Math.round(invested),
    lent: Math.round(lent),
    monthIncome,
    monthExpense,
    savingsRate: monthIncome > 0 ? Math.round(((monthIncome - monthExpense) / monthIncome) * 100) : null,
    salesMonth,
    profitMonth: salesMonth - costsMonth,
    movements30: txs.filter((t) => t.date > now - 30 * DAY).length,
    goalsPct: goalTarget > 0 ? Math.round((goals.reduce((s, g) => s + Math.min(g.saved, g.target), 0) / goalTarget) * 100) : null,
    goalsDone: goals.filter((g) => g.saved >= g.target).length,
    openCredits: credits.filter((c) => !c.paidAt).length,
    updatedAt: now,
    // Datos de hábito: solo si la persona los aceptó aparte
    ...(hasHabitConsent()
      ? {
          profession: readAvatar().cfg.profession,
          incomeKind: readIncome().kinds[0] ?? undefined,
          incomeCycle: readIncome().chosen ? readIncome().cycle : undefined,
          level,
          streak: streaks(txs, now).current,
          pathDays14: pathDaysLast14(game.pathDays, bogotaIso(now)),
          activeDays30: new Set(recent.map((t) => new Date(t.date).toDateString())).size,
          coachScore: analyzeCoach({ txs, accounts, pockets, debts, businesses, now }).score,
          rateHistory: monthlyRates(txs).slice(-6).map((r) => ({ m: r.month, rate: r.rate })),
          ...(usage ? { usage } : {}),
        }
      : {}),
  }
}

const todayKey = () => bogotaIso(Date.now())

export async function pushStats(uid: string, name: string, email: string) {
  const stats = await computeStats()
  const prev = await getDoc(statsRef(uid)).catch(() => null)
  const history = ((prev?.exists() ? prev.data().history : []) as Stats['history']).filter((h) => h.d !== todayKey())
  history.push({ d: todayKey(), net: stats.net })
  await setDoc(statsRef(uid), { ...stats, name, email, history: history.slice(-120) })
}

/* ───────────── Respaldo en la nube ───────────── */

/** Activa o apaga el resumen de pendientes por correo. */
export async function setEmailReminders(uid: string, name: string, email: string, on: boolean, share: boolean) {
  await setDoc(profileRef(uid), { displayName: name, email, shareStats: share, emailReminders: on, lastSeen: serverTimestamp() }, { merge: true })
  cacheProfile(uid, { displayName: name, email, shareStats: share, emailReminders: on, consentAt: null })
  if (on) await pushNotify(uid, name, email)
  else await deleteDoc(notifyRef(uid)).catch(() => undefined)
}

/**
 * Deja listo lo que el servicio de correo necesita: tu correo y la lista de pendientes de hoy
 * (título y detalle). Solo tú y el servicio de envío pueden leerlo; el admin no.
 */
export async function pushNotify(uid: string, name: string, email: string) {
  const items = (await computeReminders()).filter((r) => r.level !== 'info').slice(0, 12)
  // Último movimiento registrado: el servicio lo usa para no insistir con "registra tu día" a quien ya lo hizo
  const last = await db.transactions.where('date').belowOrEqual(Date.now()).last()
  // La hora en que suele anotar (para un aviso suave a esa hora) y el último "hoy no gasté" (cuenta como anotado)
  const recent = await db.transactions.where('date').above(Date.now() - 30 * DAY).toArray()
  const quiet = exportGame().quiet
  await setDoc(notifyRef(uid), { name, email, enabled: true, items: items.map((r) => ({ title: r.title, detail: r.detail, level: r.level })), lastTxAt: last?.date ?? 0, lastQuietAt: quiet[quiet.length - 1] ?? 0, usualHour: usualHour(recent), digest: await buildDigest(), updatedAt: serverTimestamp() }, { merge: true })
}

export type SyncStatus = { state: 'idle' | 'syncing' | 'ok' | 'offline' | 'error'; last: number | null; message?: string }

let status: SyncStatus = { state: 'idle', last: null }
const listeners = new Set<() => void>()
const setStatus = (s: SyncStatus) => {
  status = s
  if (s.state === 'ok') markCloudOk()
  listeners.forEach((l) => l())
}

export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => status,
  )

/* ───────────── Sincronización entre dispositivos ─────────────
 * La nube guarda una foto completa de tus datos con un número de versión (`rev`) y quién la escribió (`deviceId`).
 *  - Cada dispositivo recuerda sobre qué versión está basado. Si la nube trae una más nueva de OTRO dispositivo,
 *    se actualiza solo y en vivo (onSnapshot).
 *  - Para subir, compara versiones dentro de una transacción: nunca pisa en silencio lo que subió otro dispositivo.
 *  - Si había cambios sin subir justo cuando llegaron los del otro dispositivo, antes de actualizar se guarda
 *    una copia de lo que había aquí (backup/conflict) para poder recuperarla.
 */

const DEVICE_KEY = 'myfinance:device'
const revKey = (uid: string) => `myfinance:rev:${uid}`
const dirtyKey = (uid: string) => `myfinance:dirty:${uid}`
const conflictKey = (uid: string) => `myfinance:conflict:${uid}`
const conflictRef = (uid: string) => doc(fs, 'users', uid, 'backup', 'conflict')

function lsGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function lsSet(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* sin almacenamiento */
  }
}

export function deviceId(): string {
  let id = lsGet(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    lsSet(DEVICE_KEY, id)
  }
  return id
}
const readRev = (uid: string): number | null => {
  const raw = lsGet(revKey(uid))
  return raw === null ? null : Number(raw)
}
const isDirty = (uid: string) => lsGet(dirtyKey(uid)) === '1'
const setDirty = (uid: string, v: boolean) => lsSet(dirtyKey(uid), v ? '1' : null)
/** Cuenta los cambios locales: si cambió algo mientras se subía, no se debe dar por limpio lo que quedó sin subir. */
let mutations = 0

type BackupDoc = BackupHead

/** Arma el texto completo de la copia (ver backupStore.ts) */
const readJson = (uid: string, head: BackupDoc) => readBackupJson(fs, uid, head)

/** Escribe la copia dentro de una transacción de este dispositivo (ver backupStore.ts) */
const writeBackup = (tx: Transaction, uid: string, json: string, rev: number, prevParts: number) => writeBackupDoc(fs, tx, uid, json, rev, prevParts, deviceId())

class ConflictError extends Error {
  remote: BackupDoc
  constructor(remote: BackupDoc) {
    super('La nube tiene cambios de otro dispositivo')
    this.remote = remote
  }
}

/** Mientras se aplica lo que llegó de la nube, los cambios locales que eso provoca no cuentan como "míos". */
let applying = false
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Quita lo que cambia en cada exportación para poder comparar dos fotos de datos. */
const fingerprint = (p: unknown) => {
  const { exportedAt: _skip, ...rest } = p as Record<string, unknown>
  void _skip
  return JSON.stringify(rest)
}

/** Reemplaza los datos locales por los de la nube. Si esto pisa cambios locales sin subir, guarda antes una copia. */
async function applyRemote(uid: string, remote: BackupDoc) {
  const remoteJson = await readJson(uid, remote)
  if (!remoteJson) return
  applying = true
  try {
    const incoming = JSON.parse(remoteJson) as Record<string, unknown>
    const local = await buildPayload()
    if (fingerprint(local) === fingerprint(incoming)) {
      // Ya estamos iguales: solo anotamos la versión
      setRev(uid, remote.rev ?? 0)
      setDirty(uid, false)
      return
    }
    if (isDirty(uid) || readRev(uid) === null) {
      const saved = await setDoc(conflictRef(uid), { json: JSON.stringify(local), updatedAt: serverTimestamp() }).then(() => true, () => false)
      if (saved) lsSet(conflictKey(uid), '1')
    }
    await restorePayload(incoming)
    setRev(uid, remote.rev ?? 0)
    setDirty(uid, false)
    setStatus({ state: 'ok', last: Date.now(), message: 'Actualizado con los cambios de tu otro dispositivo' })
  } finally {
    await sleep(800)
    applying = false
  }
}
const setRev = (uid: string, rev: number) => lsSet(revKey(uid), String(rev))

/** ¿Guardamos una copia de lo que había en este dispositivo antes de actualizarlo? */
export const hasConflictCopy = (uid: string) => lsGet(conflictKey(uid)) === '1'
export const dismissConflictCopy = (uid: string) => lsSet(conflictKey(uid), null)

/** Vuelve a poner lo que había en este dispositivo antes de la última actualización (y lo sube). */
export async function restoreConflictCopy(uid: string) {
  const snap = await getDoc(conflictRef(uid))
  const json = snap.exists() ? (snap.data().json as string | undefined) : undefined
  if (!json) throw new Error('No encontré esa copia.')
  await restorePayload(JSON.parse(json))
  setDirty(uid, true)
  lsSet(conflictKey(uid), null)
}

/** Sube los datos si nadie más los cambió desde la última vez; si no, baja los del otro dispositivo. */
async function pushData(uid: string): Promise<'pushed' | 'pulled' | 'toobig'> {
  const seq = mutations
  const json = JSON.stringify(await buildPayload())
  if (json.length > MAX_BACKUP_BYTES) return 'toobig'
  const me = deviceId()
  try {
    const rev = await runTransaction(fs, async (tx) => {
      const cur = await tx.get(backupRef(uid))
      const data = cur.exists() ? (cur.data() as BackupDoc) : null
      const curRev = data?.rev ?? 0
      const base = readRev(uid)
      if (data && data.deviceId !== me && (base === null || curRev > base)) throw new ConflictError(data)
      writeBackup(tx, uid, json, curRev + 1, data?.parts ?? 0)
      return curRev + 1
    })
    setRev(uid, rev)
    if (mutations === seq) setDirty(uid, false)
    return 'pushed'
  } catch (e) {
    if (e instanceof ConflictError) {
      await applyRemote(uid, e.remote)
      return 'pulled'
    }
    throw e
  }
}

export async function pushBackup(uid: string, name: string, email: string, share: boolean, emailReminders = false) {
  if (!navigator.onLine) {
    setStatus({ state: 'offline', last: status.last })
    return
  }
  setStatus({ state: 'syncing', last: status.last })
  try {
    // Los datos solo se suben si cambiaron aquí (o si esta es la primera vez): abrir la app no pisa nada
    if (isDirty(uid) || readRev(uid) === null) {
      if ((await pushData(uid)) === 'toobig') {
        setStatus({ state: 'error', last: status.last, message: 'Tus datos son demasiado grandes para el respaldo en la nube. Descarga un respaldo manual.' })
        return
      }
    }
    await setDoc(profileRef(uid), { displayName: name, email, shareStats: share, lastSeen: serverTimestamp(), ...(viaApk() ? { viaApk: true } : {}) }, { merge: true })
    if (share) await pushStats(uid, name, email)
    if (emailReminders) await pushNotify(uid, name, email)
    setStatus({ state: 'ok', last: Date.now(), message: status.message?.startsWith('Actualizado') ? status.message : undefined })
  } catch {
    setStatus({ state: 'error', last: status.last, message: 'No se pudo sincronizar. Se reintentará.' })
  }
}

/**
 * Mantiene tus datos iguales en todos tus dispositivos, en vivo: sube unos segundos después de cada cambio local
 * y baja al instante lo que cambie otro dispositivo. Devuelve la función para detenerlo.
 */
export function startSync(uid: string, getIdentity: () => { name: string; email: string; share: boolean; emailReminders: boolean }) {
  let timer: number | undefined
  const me = deviceId()
  const run = () => {
    const { name, email, share, emailReminders } = getIdentity()
    void pushBackup(uid, name, email, share, emailReminders)
  }
  const schedule = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(run, 2500)
  }
  const onMutated = () => {
    if (applying) return
    mutations++
    setDirty(uid, true)
    schedule()
  }
  const onVisible = () => {
    if (document.visibilityState === 'visible' && isDirty(uid)) run()
  }

  // Aplicar de a una las versiones que lleguen de la nube
  let chain: Promise<void> = Promise.resolve()
  const unsubscribe = onSnapshot(
    backupRef(uid),
    (snap) => {
      if (snap.metadata.hasPendingWrites || !snap.exists()) return
      const remote = snap.data() as BackupDoc
      const remoteRev = remote.rev ?? 0
      const mine = readRev(uid)
      if (remote.deviceId === me) {
        if (mine === null || remoteRev > mine) setRev(uid, remoteRev)
        return
      }
      if (mine !== null && remoteRev <= mine) return
      chain = chain.then(() => applyRemote(uid, remote)).catch(() => setStatus({ state: 'error', last: status.last, message: 'No se pudo actualizar desde la nube.' }))
    },
    () => undefined,
  )

  Dexie.on('storagemutated', onMutated)
  window.addEventListener(PREFS_EVENT, onMutated)
  window.addEventListener('online', run)
  document.addEventListener('visibilitychange', onVisible)
  run()

  return () => {
    window.clearTimeout(timer)
    unsubscribe()
    Dexie.on('storagemutated').unsubscribe(onMutated)
    window.removeEventListener(PREFS_EVENT, onMutated)
    window.removeEventListener('online', run)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

/* ───────────── Diagnóstico y sincronización manual ───────────── */

export interface SyncInfo {
  cloud: { rev: number; device: string; updatedAt: number | null; bytes: number } | null
  localRev: number | null
  device: string
  dirty: boolean
}

const short = (id?: string) => (id ? id.slice(0, 6) : '—')

/** Qué hay en la nube y qué sabe este dispositivo, para entender por qué dos dispositivos no coinciden. */
export async function syncInfo(uid: string): Promise<SyncInfo> {
  const snap = await getDoc(backupRef(uid))
  const d = snap.exists() ? (snap.data() as BackupDoc & { updatedAt?: Timestamp; bytes?: number }) : null
  return {
    cloud: d ? { rev: d.rev ?? 0, device: short(d.deviceId), updatedAt: d.updatedAt?.toMillis?.() ?? null, bytes: d.bytes ?? 0 } : null,
    localRev: readRev(uid),
    device: short(deviceId()),
    dirty: isDirty(uid),
  }
}

/** Reemplaza lo de este dispositivo por lo que hay en la nube (antes guarda una copia de lo local por si acaso). */
export async function pullFromCloud(uid: string) {
  const snap = await getDoc(backupRef(uid))
  if (!snap.exists()) throw new Error('Todavía no hay nada en la nube.')
  const remote = snap.data() as BackupDoc
  // Una bajada pedida a mano siempre guarda antes lo local, aunque no hubiera cambios pendientes
  setDirty(uid, true)
  await applyRemote(uid, remote)
}

/** Sube lo de este dispositivo a la nube y reemplaza lo que haya allá. Se usa cuando este dispositivo es el correcto. */
export async function forcePushToCloud(uid: string) {
  const seq = mutations
  const json = JSON.stringify(await buildPayload())
  if (json.length > MAX_BACKUP_BYTES) throw new Error('Tus datos son demasiado grandes para la nube.')
  const rev = await runTransaction(fs, async (tx) => {
    const cur = await tx.get(backupRef(uid))
    const head = cur.exists() ? (cur.data() as BackupDoc) : null
    const curRev = head?.rev ?? 0
    writeBackup(tx, uid, json, curRev + 1, head?.parts ?? 0)
    return curRev + 1
  })
  setRev(uid, rev)
  if (mutations === seq) setDirty(uid, false)
}
