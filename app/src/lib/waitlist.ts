import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { fs } from './firebase'

/** Apunta a alguien en la lista de espera (quien aún no tiene código de invitación). */
export async function joinWaitlist(name: string, email: string) {
  await addDoc(collection(fs, 'waitlist'), { name: name.trim().slice(0, 60), email: email.trim().toLowerCase().slice(0, 120), createdAt: serverTimestamp() })
}
