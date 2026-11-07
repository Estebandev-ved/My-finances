import { EmailAuthProvider, GoogleAuthProvider, deleteUser, reauthenticateWithCredential, reauthenticateWithPopup, type User } from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore'
import { resetData } from './backup'
import { auth, fs } from './firebase'

/** ¿Esta persona entró con Google? (si no, para confirmar se le pide la contraseña) */
export const usesGoogle = (user: User | null) => !!user?.providerData.some((p) => p.providerId === 'google.com')

/** Borra cada documento de una colección personal sin detenerse si alguno falla. */
async function wipeCollection(path: string[]) {
  const snap = await getDocs(collection(fs, path[0], ...path.slice(1))).catch(() => null)
  await Promise.all((snap?.docs ?? []).map((d) => deleteDoc(d.ref).catch(() => undefined)))
}

/**
 * Elimina la cuenta de verdad: confirma la identidad, borra lo que hay en la nube, borra los datos del teléfono
 * y por último elimina el usuario. Si la confirmación falla no se toca nada.
 */
export async function deleteAccount(password?: string): Promise<void> {
  const user = auth.currentUser
  if (!user) throw new Error('No hay una sesión abierta.')

  // 1) Confirmar identidad primero: así un error aquí no deja la cuenta a medias
  if (usesGoogle(user)) await reauthenticateWithPopup(user, new GoogleAuthProvider())
  else if (user.email) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password ?? ''))

  const uid = user.uid

  // 2) Nube: lo que la persona puede borrar con las reglas actuales
  await wipeCollection(['users', uid, 'backup'])
  await wipeCollection(['users', uid, 'groups'])
  await wipeCollection(['users', uid, 'challenges'])
  const subs = await getDocs(query(collection(fs, 'pushSubs'), where('uid', '==', uid))).catch(() => null)
  await Promise.all((subs?.docs ?? []).map((d) => deleteDoc(d.ref).catch(() => undefined)))
  for (const ref of [doc(fs, 'coinPreorders', uid), doc(fs, 'notify', uid), doc(fs, 'stats', uid), doc(fs, 'members', uid), doc(fs, 'users', uid)]) await deleteDoc(ref).catch(() => undefined)

  // 3) Datos del teléfono
  await resetData().catch(() => undefined)
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('myfinance:'))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* sin almacenamiento */
  }

  // 4) El usuario
  await deleteUser(user)
}

export function deleteAccountMessage(e: unknown): string {
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : ''
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') return 'Esa contraseña no es la correcta.'
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'Cancelaste la confirmación. No se borró nada.'
  if (code === 'auth/network-request-failed') return 'Sin internet. No se borró nada, inténtalo con conexión.'
  if (code === 'auth/too-many-requests') return 'Demasiados intentos. Espera un momento y vuelve a probar.'
  return 'No se pudo borrar la cuenta. No se perdió nada, inténtalo de nuevo.'
}
