import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { fs } from './firebase'

/** Desde cuántos días de uso se invita a opinar. */
export const REVIEW_AFTER_DAYS = 5
const DAY = 86_400_000
const DONE = 'myfinance:review-done'
const LATER = 'myfinance:review-later'
const REASK_AFTER = 7 * DAY

export type ReviewStatus = 'pending' | 'approved' | 'hidden'

export interface MyReview {
  stars: number
  text: string
  name: string
  /** La persona dejó que su reseña se muestre en la web pública */
  publicOk: boolean
  status: ReviewStatus
}

const get = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const set = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k)
    else localStorage.setItem(k, v)
  } catch {
    /* sin almacenamiento */
  }
}

/** Primer nombre, sin apellidos (es lo que se muestra en la web por defecto). */
export const firstName = (full: string) => full.trim().split(/\s+/)[0]?.slice(0, 30) ?? ''

/** ¿Ya lleva suficientes días usando la app (y volvió al menos otro día)? */
export const reviewDue = (firstTxAt: number | null, activeDays: number, now: number) => firstTxAt !== null && now - firstTxAt >= REVIEW_AFTER_DAYS * DAY && activeDays >= 2

export const reviewHidden = () => get(DONE) !== null || Date.now() - Number(get(LATER) ?? 0) < REASK_AFTER
export const snoozeReview = () => set(LATER, String(Date.now()))

export async function getMyReview(uid: string): Promise<MyReview | null> {
  const s = await getDoc(doc(fs, 'reviews', uid))
  if (!s.exists()) return null
  const d = s.data()
  return { stars: d.stars, text: d.text, name: d.name, publicOk: !!d.publicOk, status: d.status }
}

/** ¿El texto parece traer datos personales (correo, enlace, teléfono)? Esas esperan la revisión del admin. */
export const looksPersonal = (text: string) => /@|https?:|www\.|\d{7,}/i.test(text)

/**
 * Estado con el que se guarda: sale sola en la web si la persona dejó publicar, puso 4 o 5 estrellas y el texto no
 * parece traer datos personales; el resto queda pendiente. Si el admin la ocultó, no vuelve a salir sola.
 */
export function reviewStatus(r: { stars: number; text: string; publicOk: boolean }, previous?: ReviewStatus): ReviewStatus {
  return r.publicOk && r.stars >= 4 && !looksPersonal(r.text) && previous !== 'hidden' ? 'approved' : 'pending'
}

/**
 * Guarda (o reemplaza) la reseña. Con 1 o 2 estrellas nunca se ofrece publicar: es una queja para mejorar.
 * Devuelve el estado en que quedó.
 */
export async function saveReview(uid: string, r: { stars: number; text: string; name: string; publicOk: boolean }, previous?: ReviewStatus): Promise<{ status: ReviewStatus; publicOk: boolean }> {
  const publicOk = r.publicOk && r.stars >= 3
  const status = reviewStatus({ ...r, publicOk }, previous)
  await setDoc(doc(fs, 'reviews', uid), {
    uid,
    name: firstName(r.name) || 'Anónimo',
    stars: r.stars,
    text: r.text.trim().slice(0, 300),
    publicOk,
    status,
    createdAt: serverTimestamp(),
  })
  set(DONE, String(Date.now()))
  return { status, publicOk }
}

/** Borra la reseña (la retira de la web) y deja que la tarjeta pueda volver a salir. */
export async function deleteReview(uid: string) {
  await deleteDoc(doc(fs, 'reviews', uid))
  set(DONE, null)
}

/** Si en la nube ya hay una reseña (por ejemplo, tras reinstalar), no se vuelve a invitar. */
export function markReviewDone() {
  set(DONE, String(Date.now()))
}
