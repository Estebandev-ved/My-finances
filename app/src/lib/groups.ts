import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { fs } from './firebase'
import { normalizeCode } from './members'

export interface GroupDoc {
  id: string
  name: string
  target: number
  deadline?: number | null
  ownerId: string
  ownerName: string
  joinCode: string
}

export interface GroupMember {
  uid: string
  name: string
}

export interface Contribution {
  id: string
  uid: string
  name: string
  amount: number
  note?: string
  date: number
}

export interface MyGroup {
  gid: string
  name: string
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const JOIN_LENGTH = 6

const newJoinCode = () => Array.from(crypto.getRandomValues(new Uint8Array(JOIN_LENGTH)), (b) => ALPHABET[b % ALPHABET.length]).join('')
export const prettyJoin = (c: string) => (c.length === JOIN_LENGTH ? `${c.slice(0, 3)}-${c.slice(3)}` : c)

const indexRef = (uid: string, gid: string) => doc(fs, 'users', uid, 'groups', gid)

/** Crea una meta en grupo y te pone como primer integrante. Devuelve su id y el código para invitar a los demás. */
export async function createGroup(uid: string, userName: string, data: { name: string; target: number; deadline?: number }) {
  const gid = doc(collection(fs, 'groups')).id
  const joinCode = newJoinCode()
  const batch = writeBatch(fs)
  batch.set(doc(fs, 'groups', gid), { name: data.name, target: data.target, deadline: data.deadline ?? null, ownerId: uid, ownerName: userName, joinCode, createdAt: serverTimestamp() })
  batch.set(doc(fs, 'groups', gid, 'members', uid), { uid, name: userName, joinedAt: serverTimestamp() })
  batch.set(doc(fs, 'joinCodes', joinCode), { gid, ownerId: uid, createdAt: serverTimestamp() })
  batch.set(indexRef(uid, gid), { gid, name: data.name, joinedAt: serverTimestamp() })
  await batch.commit()
  return { gid, joinCode }
}

/** Entra a un grupo con su código. Lanza un Error con mensaje claro si no sirve. */
export async function joinGroup(uid: string, userName: string, rawCode: string) {
  const code = normalizeCode(rawCode)
  if (code.length !== JOIN_LENGTH) throw new Error('El código del grupo tiene 6 letras y números.')
  const snap = await getDoc(doc(fs, 'joinCodes', code)).catch(() => null)
  if (!snap?.exists()) throw new Error('Ese código no existe.')
  const gid = snap.data().gid as string

  try {
    await setDoc(doc(fs, 'groups', gid, 'members', uid), { uid, name: userName, code, joinedAt: serverTimestamp() })
  } catch {
    throw new Error('No se pudo entrar al grupo. Revisa tu conexión.')
  }
  const group = await getDoc(doc(fs, 'groups', gid))
  await setDoc(indexRef(uid, gid), { gid, name: (group.data()?.name as string) ?? 'Meta en grupo', joinedAt: serverTimestamp() })
}

export const leaveGroup = async (uid: string, gid: string) => {
  await deleteDoc(doc(fs, 'groups', gid, 'members', uid)).catch(() => undefined)
  await deleteDoc(indexRef(uid, gid))
}

/** Solo quien creó la meta: la borra con todo lo que tiene dentro. */
export async function deleteGroup(uid: string, group: GroupDoc) {
  for (const sub of ['contributions', 'members'] as const) {
    const docs = await getDocs(collection(fs, 'groups', group.id, sub))
    // el dueño se borra al final de los integrantes para no perder permisos a mitad
    for (const d of docs.docs.filter((x) => x.id !== uid)) await deleteDoc(d.ref)
  }
  await deleteDoc(doc(fs, 'joinCodes', group.joinCode)).catch(() => undefined)
  await deleteDoc(doc(fs, 'groups', group.id, 'members', uid)).catch(() => undefined)
  await deleteDoc(doc(fs, 'groups', group.id))
  await deleteDoc(indexRef(uid, group.id))
}

export const addContribution = (gid: string, uid: string, name: string, amount: number, note?: string) =>
  addDoc(collection(fs, 'groups', gid, 'contributions'), { uid, name, amount, note: note || null, date: Date.now() })

export const deleteContribution = (gid: string, id: string) => deleteDoc(doc(fs, 'groups', gid, 'contributions', id))

/** Los grupos en los que estoy (en vivo). */
export function useMyGroups(uid: string) {
  const [groups, setGroups] = useState<MyGroup[] | null>(null)
  useEffect(
    () =>
      onSnapshot(
        collection(fs, 'users', uid, 'groups'),
        (s) => setGroups(s.docs.map((d) => d.data() as MyGroup)),
        () => setGroups([]),
      ),
    [uid],
  )
  return groups
}

/** Un grupo con sus integrantes y aportes (en vivo). `group === null` si ya no existe o no tengo acceso. */
export function useGroup(gid: string) {
  const [group, setGroup] = useState<GroupDoc | null | undefined>(undefined)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [contributions, setContributions] = useState<Contribution[]>([])

  useEffect(() => {
    const u1 = onSnapshot(
      doc(fs, 'groups', gid),
      (s) => setGroup(s.exists() ? ({ id: s.id, ...s.data() } as GroupDoc) : null),
      () => setGroup(null),
    )
    const u2 = onSnapshot(collection(fs, 'groups', gid, 'members'), (s) => setMembers(s.docs.map((d) => d.data() as GroupMember)), () => undefined)
    const u3 = onSnapshot(
      query(collection(fs, 'groups', gid, 'contributions'), orderBy('date', 'desc'), limit(200)),
      (s) => setContributions(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Contribution)),
      () => undefined,
    )
    return () => {
      u1()
      u2()
      u3()
    }
  }, [gid])

  return { group, members, contributions }
}
