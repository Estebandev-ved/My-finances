import Dexie from 'dexie'
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { readAvatar, type Profession } from './avatar'
import { db } from './db'
import { fs } from './firebase'
import { bogotaIso } from './clock'
import { computeGame, exportGame, streaks } from './game'

/** Días de la ruta diaria completados entre dos fechas (AAAA-MM-DD, ambas incluidas). */
export const pathDaysBetween = (pathDays: string[], from: string, to: string) => pathDays.filter((d) => d >= from && d <= to).length
import { normalizeCode } from './members'

const DAY = 86_400_000
const JOIN_LENGTH = 6
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Qué se compara entre los amigos. Es un solo número que cada quien calcula en su teléfono. */
export type Metric = 'days' | 'streak' | 'savings' | 'path'

export const METRICS: { id: Metric; label: string; unit: string; hint: string }[] = [
  { id: 'path', label: 'Ruta diaria', unit: 'días', hint: 'Quién completa más días su ruta diaria (anotar, revisar y aprender). Tampoco depende de cuánto ganes.' },
  { id: 'days', label: 'Días anotando', unit: 'días', hint: 'Quién anota sus movimientos más días. Es justo para todos: no depende de cuánto ganes.' },
  { id: 'streak', label: 'Racha', unit: 'días seguidos', hint: 'Quién mantiene más días seguidos anotando.' },
  { id: 'savings', label: '% de ahorro', unit: '%', hint: 'Quién ahorra más de lo que le entra durante el reto. Solo se comparte el porcentaje, nunca montos.' },
]

export interface ChallengeDoc {
  id: string
  name: string
  metric: Metric
  startAt: number
  endAt: number
  ownerId: string
  ownerName: string
  joinCode: string
}

export interface Score {
  uid: string
  name: string
  value: number
  profession?: Profession
  level?: number
}

export interface MyChallenge {
  cid: string
  name: string
}

const newJoinCode = () => Array.from(crypto.getRandomValues(new Uint8Array(JOIN_LENGTH)), (b) => ALPHABET[b % ALPHABET.length]).join('')
const indexRef = (uid: string, cid: string) => doc(fs, 'users', uid, 'challenges', cid)
const scoreRef = (cid: string, uid: string) => doc(fs, 'challenges', cid, 'scores', uid)

const startOfDay = (ts: number) => {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Mi número para un reto, calculado solo con mis datos del periodo. */
export async function computeMetric(metric: Metric, startAt: number, endAt: number, now = Date.now()): Promise<number> {
  const upTo = Math.min(now, endAt)
  if (metric === 'path') return pathDaysBetween(exportGame().pathDays, bogotaIso(startAt), bogotaIso(upTo))
  const txs = (await db.transactions.toArray()).filter((t) => t.date <= upTo)
  const inRange = txs.filter((t) => t.date >= startAt)
  if (metric === 'days') return new Set(inRange.map((t) => startOfDay(t.date))).size
  if (metric === 'streak') return streaks(txs, upTo).current
  const inc = inRange.filter((t) => t.type !== 'expense').reduce((s, t) => s + t.amount, 0)
  const exp = inRange.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return inc > 0 ? Math.max(-100, Math.min(100, Math.round(((inc - exp) / inc) * 100))) : 0
}

/** Mi nivel actual (se muestra junto a mi nombre en el ranking). */
async function myLevel() {
  const [txs, goals, pockets] = await Promise.all([db.transactions.toArray(), db.goals.toArray(), db.pockets.toArray()])
  let saved: { lessons: Record<string, number>; claimed: string[] } = { lessons: {}, claimed: [] }
  try {
    saved = { lessons: {}, claimed: [], ...(JSON.parse(localStorage.getItem('myfinance:game') ?? '{}') as object) }
  } catch {
    /* sin almacenamiento */
  }
  return computeGame({ txs, goals, pockets, lessons: saved.lessons, claimed: saved.claimed, now: Date.now() }).level
}

/** Crea un reto y te pone como primer participante. */
export async function createChallenge(uid: string, userName: string, data: { name: string; metric: Metric; days: number }) {
  const cid = doc(collection(fs, 'challenges')).id
  const joinCode = newJoinCode()
  const startAt = startOfDay(Date.now())
  const endAt = startAt + data.days * DAY - 1
  const value = await computeMetric(data.metric, startAt, endAt)
  const batch = writeBatch(fs)
  batch.set(doc(fs, 'challenges', cid), { name: data.name, metric: data.metric, startAt, endAt, ownerId: uid, ownerName: userName, joinCode, createdAt: serverTimestamp() })
  batch.set(scoreRef(cid, uid), { uid, name: userName, value, profession: readAvatar().cfg.profession, level: await myLevel(), updatedAt: Date.now() })
  batch.set(doc(fs, 'challengeCodes', joinCode), { cid, ownerId: uid, createdAt: serverTimestamp() })
  batch.set(indexRef(uid, cid), { cid, name: data.name, joinedAt: serverTimestamp() })
  await batch.commit()
  return { cid, joinCode }
}

/** Entra a un reto con su código. Lanza un Error con mensaje claro si no sirve. */
export async function joinChallenge(uid: string, userName: string, rawCode: string) {
  const code = normalizeCode(rawCode)
  if (code.length !== JOIN_LENGTH) throw new Error('El código del reto tiene 6 letras y números.')
  const snap = await getDoc(doc(fs, 'challengeCodes', code)).catch(() => null)
  if (!snap?.exists()) throw new Error('Ese código no existe.')
  const cid = snap.data().cid as string
  try {
    await setDoc(scoreRef(cid, uid), { uid, name: userName, code, value: 0, profession: readAvatar().cfg.profession, level: await myLevel(), updatedAt: Date.now() })
  } catch {
    throw new Error('No se pudo entrar al reto. Revisa tu conexión.')
  }
  const ch = await getDoc(doc(fs, 'challenges', cid))
  const data = ch.data() as Omit<ChallengeDoc, 'id'> | undefined
  await setDoc(indexRef(uid, cid), { cid, name: data?.name ?? 'Reto', joinedAt: serverTimestamp() })
  if (data) await updateScore(uid, userName, { id: cid, ...data })
}

export const leaveChallenge = async (uid: string, cid: string) => {
  await deleteDoc(scoreRef(cid, uid)).catch(() => undefined)
  await deleteDoc(indexRef(uid, cid))
}

/** Solo quien creó el reto: lo borra con todos sus participantes. */
export async function deleteChallenge(uid: string, ch: ChallengeDoc) {
  const scores = await getDocs(collection(fs, 'challenges', ch.id, 'scores'))
  for (const d of scores.docs.filter((x) => x.id !== uid)) await deleteDoc(d.ref)
  await deleteDoc(doc(fs, 'challengeCodes', ch.joinCode)).catch(() => undefined)
  await deleteDoc(scoreRef(ch.id, uid)).catch(() => undefined)
  await deleteDoc(doc(fs, 'challenges', ch.id))
  await deleteDoc(indexRef(uid, ch.id))
}

async function updateScore(uid: string, userName: string, ch: ChallengeDoc) {
  const value = await computeMetric(ch.metric, ch.startAt, ch.endAt)
  await updateDoc(scoreRef(ch.id, uid), { name: userName, value, profession: readAvatar().cfg.profession, level: await myLevel(), updatedAt: Date.now() })
}

/** Pone al día mi número en cada reto que sigue vivo. Falla en silencio si no hay internet. */
export async function syncMyScores(uid: string, userName: string) {
  if (!navigator.onLine) return
  const index = await getDocs(collection(fs, 'users', uid, 'challenges')).catch(() => null)
  if (!index) return
  for (const d of index.docs) {
    const cid = d.id
    try {
      const snap = await getDoc(doc(fs, 'challenges', cid))
      if (!snap.exists()) continue
      const ch = { id: cid, ...(snap.data() as Omit<ChallengeDoc, 'id'>) }
      // Un día después de terminar el reto, el resultado queda congelado
      if (Date.now() > ch.endAt + DAY) continue
      await updateScore(uid, userName, ch)
    } catch {
      /* se reintenta la próxima vez */
    }
  }
}

/** Mantiene mi puntaje al día mientras la app está abierta. */
export function startChallengeSync(uid: string, userName: string) {
  let timer: number | undefined
  const run = () => void syncMyScores(uid, userName)
  const schedule = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(run, 6000)
  }
  const onVisible = () => document.visibilityState === 'visible' && schedule()
  Dexie.on('storagemutated', schedule)
  document.addEventListener('visibilitychange', onVisible)
  schedule()
  return () => {
    window.clearTimeout(timer)
    Dexie.on('storagemutated').unsubscribe(schedule)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

/** Los retos en los que estoy (en vivo). */
export function useMyChallenges(uid: string) {
  const [list, setList] = useState<MyChallenge[] | null>(null)
  useEffect(
    () =>
      onSnapshot(
        collection(fs, 'users', uid, 'challenges'),
        (s) => setList(s.docs.map((d) => d.data() as MyChallenge)),
        () => setList([]),
      ),
    [uid],
  )
  return list
}

/** Un reto con su ranking en vivo. `challenge === null` si ya no existe o no tengo acceso. */
export function useChallenge(cid: string) {
  const [challenge, setChallenge] = useState<ChallengeDoc | null | undefined>(undefined)
  const [scores, setScores] = useState<Score[]>([])
  useEffect(() => {
    const u1 = onSnapshot(
      doc(fs, 'challenges', cid),
      (s) => setChallenge(s.exists() ? ({ id: s.id, ...s.data() } as ChallengeDoc) : null),
      () => setChallenge(null),
    )
    const u2 = onSnapshot(collection(fs, 'challenges', cid, 'scores'), (s) => setScores(s.docs.map((d) => d.data() as Score).sort((a, z) => z.value - a.value)), () => undefined)
    return () => {
      u1()
      u2()
    }
  }, [cid])
  return { challenge, scores }
}
