import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { getFunctions } from 'firebase/functions'

// Dominio estándar de Firebase: Google ya lo tiene registrado, así que el inicio con Google funciona sin ajustes extra.

// La configuración web se inyecta durante el build; la seguridad real está en
// las reglas de Firestore (firestore.rules), no en ocultar estas claves.
const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: 'myfinance-gr23.firebaseapp.com',
  projectId: 'myfinance-gr23',
  storageBucket: 'myfinance-gr23.firebasestorage.app',
  messagingSenderId: '692954169810',
  appId: '1:692954169810:web:d843045b0a4128fb8c080b',
})

export const auth = getAuth(app)
export const fs = getFirestore(app)
export const fns = getFunctions(app, 'southamerica-east1')

/** Correo del administrador. Debe coincidir con firestore.rules. */
export const ADMIN_EMAIL = 'grubiano23@gmail.com'

// Con VITE_USE_EMULATORS=1 se trabaja contra los emuladores locales, sin tocar la nube real.
if (import.meta.env.VITE_USE_EMULATORS === '1') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(fs, '127.0.0.1', 8080)
}
