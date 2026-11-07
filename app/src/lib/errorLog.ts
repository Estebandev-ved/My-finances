import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { auth, fs } from './firebase'
import { BUILD_ID } from './update'
import { viaApk } from './platform'

/** Máximo de errores distintos que una sesión manda a la nube (para no inundar). */
const MAX_PER_SESSION = 5
const seen = new Set<string>()

/** Quita lo que pueda ser un dato personal (números largos, correos) y recorta el mensaje. */
export const cleanErrorMessage = (message: string) =>
  message
    .replace(/\s+/g, ' ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<correo>')
    .replace(/\d{6,}/g, '#')
    .trim()
    .slice(0, 240)

/**
 * Manda un error a la nube para poder arreglarlo antes de que alguien lo reporte. Solo si la persona tiene sesión
 * (y por las reglas, solo miembros). Guarda: mensaje limpio, pantalla, versión y si es APK o web. SIN nombre,
 * correo, movimientos ni montos, y sin identificar a la persona.
 */
export async function sendError(message: string) {
  if (!auth.currentUser || seen.size >= MAX_PER_SESSION) return
  const msg = cleanErrorMessage(message)
  if (!msg || seen.has(msg)) return
  seen.add(msg)
  try {
    await addDoc(collection(fs, 'appErrors'), { msg, where: location.pathname.slice(0, 60), v: BUILD_ID.slice(0, 40), via: viaApk() ? 'apk' : 'web', at: serverTimestamp() })
  } catch {
    /* sin red o sin permiso: no pasa nada */
  }
}
