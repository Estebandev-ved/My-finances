import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { fs } from './firebase'
import { ITEM_IDS } from './world'

export type VisitKind = 'flor' | 'estrella' | 'saludo'
export const VISIT_LABEL: Record<VisitKind, string> = { flor: 'te dejó una flor', estrella: 'te dejó una estrella', saludo: 'te saludó' }

/** Lo único que se publica de mi mundo: nada de plata. */
export interface WorldView {
  name: string
  stage: number
  streak: number
  level: number
  items: string[]
  roof: string
  at: number
}

export interface Visit {
  uid: string
  name: string
  kind: VisitKind
  at: number
}

const int = (n: unknown, lo: number, hi: number, fallback: number) => (typeof n === 'number' && Number.isInteger(n) && n >= lo && n <= hi ? n : fallback)

/** Arma lo que se publica y recorta cualquier cosa rara. */
export function viewPayload(a: { name: string; stage: number; streak: number; level: number; items: string[]; roof: string }, now: number): WorldView {
  const known = new Set(ITEM_IDS)
  return {
    name: a.name.trim().slice(0, 40) || 'Alguien',
    stage: int(a.stage, 1, 7, 1),
    streak: int(a.streak, 0, 9999, 0),
    level: int(a.level, 1, 99, 1),
    items: [...new Set(a.items.filter((i) => known.has(i)))].slice(0, 20),
    roof: /^#[0-9a-fA-F]{6}$/.test(a.roof) ? a.roof : '',
    at: now,
  }
}

/** Lee un mundo publicado, aunque venga de la nube con datos raros. null si esa persona no lo comparte. */
export function cleanView(raw: unknown): WorldView | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  return viewPayload(
    {
      name: typeof r.name === 'string' ? r.name : '',
      stage: Number(r.stage),
      streak: Number(r.streak),
      level: Number(r.level),
      items: Array.isArray(r.items) ? r.items.filter((i): i is string => typeof i === 'string') : [],
      roof: typeof r.roof === 'string' ? r.roof : '',
    },
    typeof r.at === 'number' ? r.at : 0,
  )
}

export const publishWorld = (uid: string, view: WorldView) => setDoc(doc(fs, 'worldViews', uid), view)
export const unpublishWorld = (uid: string) => deleteDoc(doc(fs, 'worldViews', uid))

export async function getWorldView(uid: string): Promise<WorldView | null> {
  const snap = await getDoc(doc(fs, 'worldViews', uid))
  return snap.exists() ? cleanView(snap.data()) : null
}

/** Deja (o cambia) mi visita en el mundo de otra persona: una sola por visitante. */
export const leaveVisit = (ownerUid: string, myUid: string, myName: string, kind: VisitKind) => setDoc(doc(fs, 'worldViews', ownerUid, 'visits', myUid), { name: myName.trim().slice(0, 40) || 'Alguien', kind, at: Date.now() })
export const removeVisit = (ownerUid: string, visitorUid: string) => deleteDoc(doc(fs, 'worldViews', ownerUid, 'visits', visitorUid))

/** Cuántas flores y estrellas se dibujan en el mundo (máximo 6 en total). */
export const giftsFrom = (visits: Visit[]): VisitKind[] => visits.filter((v) => v.kind !== 'saludo').map((v) => v.kind).slice(0, 6)

/** Las visitas que me han dejado (solo yo las veo). Sin conexión o sin permiso, la lista queda vacía. */
export function useVisits(uid: string | undefined, enabled: boolean): Visit[] {
  const [visits, setVisits] = useState<Visit[]>([])
  useEffect(() => {
    if (!uid || !enabled) return
    return onSnapshot(
      collection(fs, 'worldViews', uid, 'visits'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const x = d.data() as Record<string, unknown>
            const kind = x.kind === 'flor' || x.kind === 'estrella' || x.kind === 'saludo' ? x.kind : null
            return kind ? { uid: d.id, name: typeof x.name === 'string' ? x.name.slice(0, 40) : 'Alguien', kind, at: typeof x.at === 'number' ? x.at : 0 } : null
          })
          .filter((v): v is Visit => v !== null)
          .sort((a, z) => z.at - a.at)
        setVisits(list)
      },
      () => setVisits([]),
    )
  }, [uid, enabled])
  return enabled ? visits : []
}
