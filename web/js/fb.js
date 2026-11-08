// Conexión a Firebase para la web informativa. La configuración web es pública por diseño:
// la seguridad real está en app/firestore.rules (siteDays, siteVisitors, siteApk, siteApkParts).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'
import { getFirestore, doc, getDoc, getDocs, collection, query, where, setDoc, increment, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'

export const app = initializeApp({
  apiKey: globalThis.MYFINANCE_FIREBASE_API_KEY,
  authDomain: 'myfinance-gr23.firebaseapp.com',
  projectId: 'myfinance-gr23',
  storageBucket: 'myfinance-gr23.firebasestorage.app',
  messagingSenderId: '692954169810',
  appId: '1:692954169810:web:d843045b0a4128fb8c080b',
})
export const db = getFirestore(app)

export const ADMIN_EMAIL = 'grubiano23@gmail.com'
/** Hoy como AAAA-MM-DD en hora de Colombia. */
export const dayKey = (ms = Date.now()) => new Date(ms - 5 * 3_600_000).toISOString().slice(0, 10)

/** Suma 1 al contador del día. Si falla (sin red, bloqueador) no pasa nada: la página sigue igual. */
export async function bump(field) {
  try {
    await setDoc(doc(db, 'siteDays', dayKey()), { [field]: increment(1) }, { merge: true })
  } catch {
    /* sin conteo */
  }
}

const safeGet = (k) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const safeSet = (k, v) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* sin almacenamiento */
  }
}

/** Cuenta la visita una vez por día y por navegador; registra un visitante único la primera vez (id al azar, sin datos personales). */
export async function trackVisit() {
  const today = dayKey()
  if (safeGet('mf:lastVisit') === today) return
  safeSet('mf:lastVisit', today)
  await bump('views')
  if (!safeGet('mf:vid')) {
    const id = crypto.randomUUID().replaceAll('-', '')
    safeSet('mf:vid', id)
    try {
      await setDoc(doc(db, 'siteVisitors', id), { at: serverTimestamp() })
    } catch {
      /* sin conteo */
    }
  }
}

/**
 * Reseñas que se pueden mostrar: la persona dejó publicarla Y el admin la aprobó (las reglas de Firestore
 * solo dejan leer esas). Si falla, no se muestra la sección.
 */
export async function getReviews() {
  try {
    const s = await getDocs(query(collection(db, 'reviews'), where('status', '==', 'approved'), where('publicOk', '==', true)))
    return s.docs
      .map((d) => d.data())
      .sort((a, z) => (z.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
      .slice(0, 24)
  } catch {
    return []
  }
}

/** Resultados de las preguntas de un toque, ya sumados (solo las que tienen 5 respuestas o más). */
export async function getPollStats() {
  try {
    const s = await getDoc(doc(db, 'pollStats', 'summary'))
    return s.exists() ? (s.data().polls ?? {}) : {}
  } catch {
    return {}
  }
}

export async function getApkMeta() {
  try {
    const s = await getDoc(doc(db, 'siteApk', 'current'))
    return s.exists() ? s.data() : null
  } catch {
    return null
  }
}

const b64ToBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))

/** Baja los pedazos del APK, los une y verifica que no esté dañado (sha-256). */
export async function fetchApk(meta, onProgress) {
  const chunks = []
  for (let n = 0; n < meta.parts; n++) {
    const s = await getDoc(doc(db, 'siteApkParts', `apk-${meta.id}-${n}`))
    if (!s.exists()) throw new Error('Falta un pedazo del archivo')
    chunks.push(b64ToBytes(s.data().data))
    onProgress?.((n + 1) / meta.parts)
  }
  const blob = new Blob(chunks, { type: 'application/vnd.android.package-archive' })
  const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  const hex = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
  if (hex !== meta.sha256) throw new Error('El archivo llegó dañado')
  return blob
}
