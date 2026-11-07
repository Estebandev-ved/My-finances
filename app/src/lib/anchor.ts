import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { fs } from './firebase'
import { dayRoot, ledgerDays, reconcileLedger, todayKey } from './ledger'

/**
 * SELLOS DE TIEMPO — una vez terminado un día, se escribe en la nube SOLO la raíz de Merkle de las entradas de
 * ese día (64 letras/números) con la hora del servidor de Google (serverTimestamp). Nunca montos, notas ni
 * categorías. La regla de Firestore solo deja crear el documento una vez: no se puede editar ni borrar. Si más
 * adelante alguien reescribe el libro de ese día, su raíz ya no coincide con la sellada.
 *
 * Todo corre en el cliente (no hay Cloud Functions). Solo se sellan días ANTERIORES a hoy: las entradas de un
 * día pasado ya no crecen (el libro solo añade al final y el reloj nunca retrocede dentro de él).
 *
 * Documento: anchors/{uid}_{AAAA-MM-DD}_{dispositivo}. El sufijo de dispositivo (8 caracteres) existe porque cada
 * dispositivo tiene su propia cadena y, por tanto, su propia raíz del mismo día; así dos dispositivos de una
 * misma persona no se pelean por el mismo documento (que solo se puede crear una vez).
 */

const DEVICE_KEY = 'myfinance:device' // la misma llave que usa cloud.ts
const MAX_PER_RUN = 40
const WRITE_TIMEOUT_MS = 10_000

function lsGet(k: string): string | null {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
function lsSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* sin almacenamiento */
  }
}

/** 8 caracteres hexadecimales que identifican este dispositivo (mismo id que usa la sincronización). */
export function deviceTag(): string {
  let id = lsGet(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    lsSet(DEVICE_KEY, id)
  }
  return id.replace(/[^0-9a-f]/gi, '').slice(0, 8).toLowerCase().padEnd(8, '0')
}

export const anchorId = (uid: string, day: string) => `${uid}_${day}_${deviceTag()}`

export interface Seal {
  day: string
  root: string
  n: number
}

const sealsKey = (uid: string) => `myfinance:seals:${uid}`

/** Sellos que este dispositivo ya puso (recordados en el teléfono para no repetir). */
export function readSeals(uid: string): Seal[] {
  try {
    const raw = lsGet(sealsKey(uid))
    return raw ? (JSON.parse(raw) as Seal[]).sort((a, b) => a.day.localeCompare(b.day)) : []
  } catch {
    return []
  }
}
function saveSeal(uid: string, s: Seal) {
  const all = readSeals(uid).filter((x) => x.day !== s.day)
  all.push(s)
  lsSet(sealsKey(uid), JSON.stringify(all))
}

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])

export interface SealResult {
  sealed: number
  /** Días que no se pudieron sellar ahora (sin conexión, o la regla aún no está publicada) */
  pending: number
  message?: string
}

/** Sella los días terminados que aún no tienen sello. Seguro de llamar muchas veces. */
export async function sealPastDays(uid: string): Promise<SealResult> {
  if (!uid) return { sealed: 0, pending: 0 }
  const today = todayKey()
  const done = new Set(readSeals(uid).map((s) => s.day))
  const todo = (await ledgerDays()).filter((d) => d < today && !done.has(d))
  if (todo.length === 0) return { sealed: 0, pending: 0 }
  if (!navigator.onLine) return { sealed: 0, pending: todo.length, message: 'Sin conexión: los sellos se ponen cuando vuelva el internet.' }

  let sealed = 0
  for (const day of todo.slice(0, MAX_PER_RUN)) {
    const { root, n } = await dayRoot(day)
    if (n === 0) continue
    const ref = doc(fs, 'anchors', anchorId(uid, day))
    try {
      await withTimeout(setDoc(ref, { uid, day, root, n, device: deviceTag(), createdAt: serverTimestamp() }), WRITE_TIMEOUT_MS)
      saveSeal(uid, { day, root, n })
      sealed++
    } catch {
      // ¿Ya estaba sellado (otra pestaña, o se perdió la memoria del teléfono)? Entonces solo se recuerda.
      const prev = await withTimeout(getDoc(ref), WRITE_TIMEOUT_MS).catch(() => null)
      if (prev?.exists()) {
        const d = prev.data() as { root?: string; n?: number }
        saveSeal(uid, { day, root: d.root ?? root, n: d.n ?? n })
        continue
      }
      return { sealed, pending: todo.length - sealed, message: 'No se pudo poner el sello ahora. Se reintenta solo.' }
    }
  }
  return { sealed, pending: Math.max(0, todo.length - sealed) }
}

export interface SealCheck {
  /** Sellos de este dispositivo que se pudieron comparar */
  checked: number
  /** Cuántos coinciden con el libro actual */
  matching: number
  /** Días cuyo libro ya no da la misma raíz que se selló */
  mismatched: string[]
  /** Hora (ms, del servidor) del primer y último sello */
  firstSealedAt: number | null
  lastSealedAt: number | null
}

/**
 * Compara el libro de cada día sellado con la raíz guardada en la nube (hora del servidor).
 * Un día que no coincide NO prueba trampa por sí solo (puede ser un teléfono nuevo o reiniciado que armó su libro de
 * nuevo); la tarjeta lo explica así. Sí es la señal más fuerte cuando la cadena además se ve rota.
 */
export async function checkSeals(uid: string): Promise<SealCheck> {
  const out: SealCheck = { checked: 0, matching: 0, mismatched: [], firstSealedAt: null, lastSealedAt: null }
  const snap = await withTimeout(getDocs(query(collection(fs, 'anchors'), where('uid', '==', uid))), 15_000)
  const mine = deviceTag()
  const rows = snap.docs.map((d) => d.data() as { day: string; root: string; n: number; device: string; createdAt?: { toMillis?: () => number } }).filter((d) => d.device === mine)
  for (const r of rows.sort((a, b) => a.day.localeCompare(b.day))) {
    const now = await dayRoot(r.day)
    out.checked++
    if (now.root === r.root && now.n === r.n) out.matching++
    else out.mismatched.push(r.day)
    const t = r.createdAt?.toMillis?.() ?? null
    if (t !== null) {
      out.firstSealedAt = out.firstSealedAt === null ? t : Math.min(out.firstSealedAt, t)
      out.lastSealedAt = out.lastSealedAt === null ? t : Math.max(out.lastSealedAt, t)
    }
    saveSeal(uid, { day: r.day, root: r.root, n: r.n })
  }
  return out
}

/** Todo lo de segundo plano: poner al día el libro y sellar los días terminados. Nunca lanza error. */
export async function startLedger(uid: string): Promise<void> {
  try {
    await reconcileLedger()
    await sealPastDays(uid)
  } catch {
    /* el historial nunca debe molestar */
  }
}
