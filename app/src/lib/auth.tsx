import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { isGrantedAdmin } from './admins'
import { ADMIN_EMAIL, auth } from './firebase'

interface AuthValue {
  user: User | null
  /** false mientras Firebase recupera la sesión guardada */
  ready: boolean
  /** Dueño o administrador nombrado por el dueño */
  isAdmin: boolean
  /** Solo el dueño: puede nombrar o quitar administradores */
  isOwnerAdmin: boolean
  signUp: (name: string, email: string, password: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  /** Entrar con la cuenta de Google (ventana emergente; redirección si está bloqueada) */
  signInGoogle: () => Promise<void>
  /** Error al volver de la redirección de Google, si lo hubo */
  redirectError: string
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  resendVerification: () => Promise<void>
  /** Vuelve a leer al usuario (para saber si ya verificó su correo) */
  refreshUser: () => Promise<void>
}

const Ctx = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [version, bump] = useState(0)
  const [redirectError, setRedirectError] = useState('')
  const [granted, setGranted] = useState(false)

  // Se espera a saber si el dueño le dio admin antes de marcar "listo", para no mostrar la pantalla de invitación de más
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        void (async () => {
          setGranted(u && u.emailVerified && u.email !== ADMIN_EMAIL ? await isGrantedAdmin(u.email) : false)
          setUser(u)
          setReady(true)
        })()
      }),
    [],
  )

  // Al volver de la redirección de Google capturamos un posible error
  useEffect(() => {
    getRedirectResult(auth).catch((e) => setRedirectError(authMessage(e)))
  }, [])

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return
    await auth.currentUser.reload()
    await auth.currentUser.getIdToken(true) // para que las reglas vean email_verified
    const u = auth.currentUser
    setGranted(u.emailVerified && u.email !== ADMIN_EMAIL ? await isGrantedAdmin(u.email) : false)
    bump((n) => n + 1)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      user,
      ready,
      isAdmin: !!user && user.emailVerified && (user.email === ADMIN_EMAIL || granted),
      isOwnerAdmin: !!user && user.emailVerified && user.email === ADMIN_EMAIL,
      signUp: async (name, email, password) => {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
        await updateProfile(cred.user, { displayName: name.trim() })
        await sendEmailVerification(cred.user).catch(() => undefined)
        setUser(auth.currentUser)
        bump((n) => n + 1)
      },
      signIn: async (email, password) => {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      },
      signInGoogle: async () => {
        const provider = new GoogleAuthProvider()
        provider.setCustomParameters({ prompt: 'select_account' })
        setRedirectError('')
        // Primero intentamos la ventana emergente (funciona también en la app instalada); si el sistema la
        // bloquea, usamos la redirección.
        try {
          await signInWithPopup(auth, provider)
        } catch (e) {
          const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : ''
          if (code === 'auth/popup-blocked') return signInWithRedirect(auth, provider)
          if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return
          throw e
        }
      },
      redirectError,
      signOut: () => fbSignOut(auth),
      resetPassword: (email) => sendPasswordResetEmail(auth, email.trim()),
      resendVerification: async () => {
        if (auth.currentUser) await sendEmailVerification(auth.currentUser)
      },
      refreshUser,
    }),
    // `version` fuerza recalcular el valor cuando se edita el usuario sin cambiar su identidad (nombre, verificación)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [user, ready, refreshUser, version, redirectError, granted],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return v
}

/** Convierte los códigos de error de Firebase en mensajes claros en español. */
export function authMessage(e: unknown): string {
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.'
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta con ese correo. Prueba entrando.'
    case 'auth/weak-password':
      return 'La contraseña es muy débil: usa al menos 8 caracteres.'
    case 'auth/invalid-email':
      return 'Ese correo no es válido.'
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
    case 'auth/network-request-failed':
      return 'No hay conexión. Revisa tu internet.'
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Ese método de entrada aún no está activado en Firebase.'
    case 'auth/account-exists-with-different-credential':
      return 'Ya existe una cuenta con ese correo. Entra con tu contraseña.'
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase.'
    default:
      return 'Algo salió mal. Inténtalo de nuevo.'
  }
}
