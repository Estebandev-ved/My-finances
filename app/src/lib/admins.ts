import { collection, deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { adminKey } from './adminEmail'
import { fs } from './firebase'

export { adminKey, validAdminEmail } from './adminEmail'

export const adminsCol = () => collection(fs, 'admins')

/** ¿Este correo fue nombrado administrador por el dueño? Sin permiso o sin internet, no. */
export async function isGrantedAdmin(email: string | null | undefined): Promise<boolean> {
  if (!email) return false
  try {
    return (await getDoc(doc(fs, 'admins', adminKey(email)))).exists()
  } catch {
    return false
  }
}

/** Solo el dueño: da acceso de administrador a un correo. */
export async function addAdmin(email: string, ownerEmail: string) {
  const key = adminKey(email)
  await setDoc(doc(fs, 'admins', key), { email: key, addedBy: adminKey(ownerEmail), addedAt: serverTimestamp() })
}

/** Solo el dueño: le quita el acceso. */
export async function removeAdmin(email: string) {
  await deleteDoc(doc(fs, 'admins', adminKey(email)))
}
