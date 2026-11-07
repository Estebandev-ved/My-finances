import { addDoc, collection, deleteDoc, doc, getDoc, increment, onSnapshot, query, serverTimestamp, setDoc, where, writeBatch, type Timestamp } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { bogotaIso } from './clock'
import { getDiagnostics } from './diag'
import { fs } from './firebase'

/* ───────────── Reportes de problemas ───────────── */

export type ReportKind = 'bug' | 'confusing' | 'other'

export const REPORT_KINDS: { id: ReportKind; label: string; hint: string }[] = [
  { id: 'bug', label: 'Algo falló', hint: 'Un error, se trabó o no hizo lo que debía' },
  { id: 'confusing', label: 'Algo es confuso', hint: 'No entendí cómo se usa' },
  { id: 'other', label: 'Otra cosa', hint: 'Un comentario o una queja' },
]

export type ReportStatus = 'new' | 'seen' | 'resolved'

export interface Report {
  id: string
  uid: string
  name: string
  kind: ReportKind
  text: string
  /** Datos técnicos en JSON (vacío si la persona no quiso adjuntarlos) */
  context: string
  status: ReportStatus
  createdAt?: Timestamp | null
  reply?: string
  repliedAt?: number
}

/** Envía un reporte. Los datos técnicos (opcionales) no incluyen movimientos ni montos. */
export async function sendReport(uid: string, name: string, data: { kind: ReportKind; text: string; tech: boolean }) {
  await addDoc(collection(fs, 'reports'), {
    uid,
    name: name.slice(0, 60),
    kind: data.kind,
    text: data.text.trim().slice(0, 1000),
    context: data.tech ? JSON.stringify(getDiagnostics()).slice(0, 2900) : '',
    status: 'new',
    createdAt: serverTimestamp(),
  })
}

const byNewest = <T extends { createdAt?: Timestamp | null }>(a: T, z: T) => (z.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER) - (a.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER)

/** Los reportes de la persona, con las respuestas del equipo (en vivo). */
export function useMyReports(uid: string) {
  const [list, setList] = useState<Report[] | null>(null)
  useEffect(
    () =>
      onSnapshot(
        query(collection(fs, 'reports'), where('uid', '==', uid)),
        (s) => setList(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Report, 'id'>) })).sort(byNewest)),
        () => setList([]),
      ),
    [uid],
  )
  return list
}

const REPLIES_KEY = 'myfinance:replies-seen'

const readSeen = () => {
  try {
    return Number(localStorage.getItem(REPLIES_KEY) ?? 0)
  } catch {
    return 0
  }
}

/** Cuántas respuestas del equipo no ha visto la persona. */
export const unreadReplies = (list: Report[] | null) => (list ?? []).filter((r) => r.reply && (r.repliedAt ?? 0) > readSeen()).length

export function markRepliesSeen() {
  try {
    localStorage.setItem(REPLIES_KEY, String(Date.now()))
  } catch {
    /* sin almacenamiento */
  }
}

/* ───────────── Buzón de ideas ───────────── */

export type IdeaStatus = 'new' | 'thinking' | 'building' | 'done'

export const IDEA_STATUS: Record<IdeaStatus, { label: string; tone: string }> = {
  new: { label: 'Nueva', tone: 'bg-elevated text-muted' },
  thinking: { label: 'Pensándola', tone: 'bg-warn/15 text-warn' },
  building: { label: 'En construcción', tone: 'bg-brand/15 text-brand-soft' },
  done: { label: '¡Ya está!', tone: 'bg-income/15 text-income' },
}

export interface Idea {
  id: string
  uid: string
  name: string
  text: string
  votes: number
  status: IdeaStatus
  createdAt?: Timestamp | null
}

export const addIdea = (uid: string, name: string, text: string) => addDoc(collection(fs, 'ideas'), { uid, name: name.slice(0, 60), text: text.trim().slice(0, 300), votes: 0, status: 'new', createdAt: serverTimestamp() })

export const deleteIdea = (id: string) => deleteDoc(doc(fs, 'ideas', id))

/** Las ideas, de la más votada a la menos (en vivo). */
export function useIdeas() {
  const [list, setList] = useState<Idea[] | null>(null)
  useEffect(
    () =>
      onSnapshot(
        collection(fs, 'ideas'),
        (s) => setList(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Idea, 'id'>) })).sort((a, z) => z.votes - a.votes || byNewest(a, z))),
        () => setList([]),
      ),
    [],
  )
  return list
}

/** Vota por una idea (o quita el voto). Cada persona vota una sola vez por idea. */
export async function setVote(ideaId: string, uid: string, on: boolean) {
  const batch = writeBatch(fs)
  const vote = doc(fs, 'ideas', ideaId, 'votes', uid)
  if (on) {
    batch.set(vote, { createdAt: serverTimestamp() })
    batch.update(doc(fs, 'ideas', ideaId), { votes: increment(1) })
  } else {
    batch.delete(vote)
    batch.update(doc(fs, 'ideas', ideaId), { votes: increment(-1) })
  }
  await batch.commit()
}

/** Las ideas por las que ya votó la persona. */
export function useMyVotes(uid: string, ideaIds: string[]) {
  const [mine, setMine] = useState<Set<string>>(new Set())
  const key = ideaIds.join(',')
  useEffect(() => {
    let alive = true
    void Promise.all(ideaIds.map(async (id) => ((await getDoc(doc(fs, 'ideas', id, 'votes', uid)).catch(() => null))?.exists() ? id : null))).then((ids) => {
      if (alive) setMine(new Set(ids.filter((x): x is string => !!x)))
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, key])
  return [mine, setMine] as const
}

/* ───────────── Pulso mensual ───────────── */

const PULSE_DONE = 'myfinance:pulse-done'
const PULSE_LATER = 'myfinance:pulse-later'
export const thisMonth = () => bogotaIso(Date.now()).slice(0, 7)

const ls = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

/** ¿Toca preguntar? Una vez al mes, y si dijo "luego", se espera una semana. */
export const pulseDue = () => ls(PULSE_DONE) !== thisMonth() && Date.now() - Number(ls(PULSE_LATER) ?? 0) > 7 * 86_400_000

export function snoozePulse() {
  try {
    localStorage.setItem(PULSE_LATER, String(Date.now()))
  } catch {
    /* sin almacenamiento */
  }
}

/** Guarda la nota del mes (0 a 10) y por qué. Una por persona y mes. */
export async function sendPulse(uid: string, name: string, nps: number, why: string) {
  const month = thisMonth()
  try {
    await setDoc(doc(fs, 'pulses', `${uid}_${month}`), { uid, name: name.slice(0, 60), month, nps, why: why.trim().slice(0, 300), createdAt: serverTimestamp() })
  } catch (e) {
    // Si ya había respondido este mes la regla no deja repetir: se da por hecho
    if (!navigator.onLine) throw e
  }
  try {
    localStorage.setItem(PULSE_DONE, month)
  } catch {
    /* sin almacenamiento */
  }
}

/* ───────────── "¿Te sirvió?" ───────────── */

export type Feature = 'coach' | 'income' | 'wrapped' | 'simulator' | 'lessons' | 'game'

export const FEATURE_LABEL: Record<Feature, string> = { coach: 'Coach', income: 'Mi ingreso', wrapped: 'Mi semana', simulator: 'Simulador', lessons: 'Lecciones', game: 'Adivina' }

export const setSignal = (uid: string, feature: Feature, value: -1 | 0 | 1) => setDoc(doc(fs, 'signals', uid), { [feature]: value, updatedAt: Date.now() }, { merge: true })

/** Los pulgares que ya dio la persona (en vivo). */
export function useSignals(uid: string) {
  const [s, setS] = useState<Partial<Record<Feature, number>>>({})
  useEffect(
    () =>
      onSnapshot(
        doc(fs, 'signals', uid),
        (d) => setS(d.exists() ? (d.data() as Partial<Record<Feature, number>>) : {}),
        () => undefined,
      ),
    [uid],
  )
  return s
}
