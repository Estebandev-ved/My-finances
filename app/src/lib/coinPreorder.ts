import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { fs } from './firebase'

/** Monedas de regalo que recibe cada fundador. */
export const COIN_GIFT = 2

/**
 * Preorden de las monedas de regalo para fundadores. Es gratis: la persona solo deja la dirección PÚBLICA de su
 * billetera (0x…) para que el admin le envíe las monedas. Nunca se pide frase semilla ni llaves.
 * Documento `coinPreorders/{uid}`; la regla de Firestore solo deja crearlo a quien entró antes de FOUNDER_UNTIL.
 */
export interface Preorder {
  uid: string
  name: string
  address: string
  amount: number
  status: 'pending' | 'sent'
  createdAt?: Timestamp
  /** Lo llena el admin al enviar (opcional) */
  tx?: string
}

const ref = (uid: string) => doc(fs, 'coinPreorders', uid)

export const createPreorder = (uid: string, name: string, address: string) =>
  setDoc(ref(uid), { uid, name: name.slice(0, 60), address, amount: COIN_GIFT, status: 'pending', createdAt: serverTimestamp() })

/** Solo se puede cancelar mientras siga pendiente (la regla lo exige). */
export const cancelPreorder = (uid: string) => deleteDoc(ref(uid))

/** undefined = cargando, null = sin preorden. */
export function usePreorder(uid: string | undefined): Preorder | null | undefined {
  const [p, setP] = useState<Preorder | null | undefined>(undefined)
  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      ref(uid),
      (s) => setP(s.exists() ? (s.data() as Preorder) : null),
      () => setP(null),
    )
  }, [uid])
  return uid ? p : null
}

/** Admin: marca una preorden como enviada, con el hash de la transacción si lo tiene. */
export const markSent = (uid: string, tx?: string) => setDoc(ref(uid), tx ? { status: 'sent', tx } : { status: 'sent' }, { merge: true })
