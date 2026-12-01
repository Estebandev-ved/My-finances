/**
 * Sello de por vida: el regalo que llega por correo a quien lleva racha (lo crea correos/send.js en `gifts/{uid}`).
 * Solo se abre desde el correo: el enlace trae `?regalo=<código>` y las reglas exigen ese código para reclamar.
 */
import { doc, getDoc, serverTimestamp, updateDoc, type Timestamp } from 'firebase/firestore'
import { fs } from './firebase'

const TOKEN_KEY = 'myfinance:gift-token'
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/
/** Tope de monedas que acepta la app de un regalo (el servidor manda 100 o 200). */
export const GIFT_MAX_COINS = 500

export interface Gift {
  kind: 'lifetime'
  coins: number
  streak: number
  status: 'sent' | 'claimed'
  sentAt?: Timestamp | null
  claimedAt?: Timestamp | null
}

/** Lee el código del enlace del correo (`?regalo=`), lo guarda para que sobreviva al inicio de sesión y limpia la barra de direcciones. */
export function captureGiftToken(): void {
  try {
    const url = new URL(window.location.href)
    const t = url.searchParams.get('regalo')
    if (t === null) return
    if (TOKEN_RE.test(t)) localStorage.setItem(TOKEN_KEY, t)
    url.searchParams.delete('regalo')
    window.history.replaceState(null, '', url.pathname + (url.search || '') + url.hash)
  } catch {
    /* sin almacenamiento o sin ventana */
  }
}

export function readGiftToken(): string | null {
  try {
    const t = localStorage.getItem(TOKEN_KEY)
    return t && TOKEN_RE.test(t) ? t : null
  } catch {
    return null
  }
}

export function clearGiftToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* sin almacenamiento */
  }
}

/** Valida lo que llegó de Firestore (nunca se confía en que tenga la forma esperada). */
export function cleanGift(raw: unknown): Gift | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (r.kind !== 'lifetime' || (r.status !== 'sent' && r.status !== 'claimed')) return null
  const coins = typeof r.coins === 'number' && Number.isInteger(r.coins) ? Math.max(0, Math.min(r.coins, GIFT_MAX_COINS)) : 0
  const streak = typeof r.streak === 'number' && Number.isFinite(r.streak) ? Math.max(0, Math.min(Math.floor(r.streak), 9999)) : 0
  return { kind: 'lifetime', coins, streak, status: r.status }
}

export async function fetchGift(uid: string): Promise<Gift | null> {
  const snap = await getDoc(doc(fs, 'gifts', uid))
  return snap.exists() ? cleanGift(snap.data()) : null
}

/** Marca el regalo como reclamado en la nube. Falla (permission-denied) si el código no es el del correo. */
export async function claimGiftRemote(uid: string, token: string): Promise<void> {
  await updateDoc(doc(fs, 'gifts', uid), { status: 'claimed', claimedAt: serverTimestamp(), proof: token })
}
