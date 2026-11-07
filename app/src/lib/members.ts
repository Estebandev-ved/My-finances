import { collection, deleteDoc, doc, getDoc, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { fs } from './firebase'

const memberKey = (uid: string) => `myfinance:member:${uid}`

/** Quita espacios y guiones y pasa a mayúsculas: "abcd-1234" → "ABCD1234". */
export const normalizeCode = (raw: string) => raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()

/** Formato amable para mostrar: ABCD-1234 */
export const prettyCode = (code: string) => (code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code)

/** ¿Ya canjeó una invitación? Si no hay internet, usa lo último que sabíamos. */
export async function isMember(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(fs, 'members', uid))
    try {
      if (snap.exists()) localStorage.setItem(memberKey(uid), '1')
      else localStorage.removeItem(memberKey(uid))
    } catch {
      /* sin almacenamiento */
    }
    return snap.exists()
  } catch (e) {
    try {
      if (localStorage.getItem(memberKey(uid)) === '1') return true
    } catch {
      /* sin almacenamiento */
    }
    throw e
  }
}

/** Canjea un código de invitación (de un solo uso). Lanza un Error con mensaje claro si no sirve. */
export async function redeemInvite(uid: string, name: string, email: string, rawCode: string) {
  const code = normalizeCode(rawCode)
  if (code.length !== 8) throw new Error('El código tiene 8 letras y números. Revísalo.')
  const inviteRef = doc(fs, 'invites', code)
  const snap = await getDoc(inviteRef).catch(() => null)
  if (!snap?.exists() || snap.data().usedBy) throw new Error('Ese código no existe o ya fue usado.')

  const batch = writeBatch(fs)
  batch.set(doc(fs, 'members', uid), { code, name, email, joinedAt: serverTimestamp() })
  batch.update(inviteRef, { usedBy: uid, usedByName: name, usedAt: serverTimestamp() })
  try {
    await batch.commit()
  } catch {
    throw new Error('No se pudo canjear. Revisa tu conexión o pide un código nuevo.')
  }
  try {
    localStorage.setItem(memberKey(uid), '1')
  } catch {
    /* sin almacenamiento */
  }
}

/* ───────────── Cupos del piloto y entrada automática ───────────── */

export interface Spots {
  max: number
  used: number
  open: boolean
}

const spotsRef = () => doc(fs, 'config', 'spots')

/** Cuántos cupos tiene el piloto. null si el admin aún no los activó o no hay internet. */
export async function getSpots(): Promise<Spots | null> {
  try {
    const snap = await getDoc(spotsRef())
    if (!snap.exists()) return null
    const d = snap.data()
    return { max: Number(d.max) || 0, used: Number(d.used) || 0, open: d.open === true }
  } catch {
    return null
  }
}

class FullError extends Error {}

/**
 * Entra solo, sin código, si quedan cupos. Todo en una transacción: crea el miembro y suma 1 al contador,
 * y las reglas de Firestore vuelven a comprobar el tope. Exige correo verificado.
 */
export async function autoJoin(uid: string, name: string, email: string): Promise<'ok' | 'full' | 'error'> {
  try {
    await runTransaction(fs, async (tx) => {
      const snap = await tx.get(spotsRef())
      const d = snap.data()
      if (!snap.exists() || !d || d.open !== true || Number(d.used) >= Number(d.max)) throw new FullError()
      tx.set(doc(fs, 'members', uid), { code: 'AUTO', name, email, joinedAt: serverTimestamp() })
      tx.update(spotsRef(), { used: Number(d.used) + 1 })
    })
  } catch (e) {
    return e instanceof FullError ? 'full' : 'error'
  }
  try {
    localStorage.setItem(memberKey(uid), '1')
  } catch {
    /* sin almacenamiento */
  }
  return 'ok'
}

/** Solo el admin: abre o cierra la entrada, cambia el tope o corrige el contador. */
export const saveSpots = (patch: Partial<Spots>) => setDoc(spotsRef(), patch, { merge: true })

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sin O, I, 0, 1 para no confundirse

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
}

/** Solo el admin: crea una invitación nueva y devuelve su código. */
export async function createInvite(adminUid: string): Promise<string> {
  const code = randomCode()
  await setDoc(doc(fs, 'invites', code), { createdAt: serverTimestamp(), createdBy: adminUid, usedBy: null })
  return code
}

export const deleteInvite = (code: string) => deleteDoc(doc(fs, 'invites', code))
export const removeMember = (uid: string) => deleteDoc(doc(fs, 'members', uid))
export const invitesCol = () => collection(fs, 'invites')
