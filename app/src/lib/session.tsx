import { createContext, useContext } from 'react'

export interface Session {
  uid: string
  name: string
  email: string
  /** ¿Comparte sus cifras resumen con el admin? */
  share: boolean
  setShare: (value: boolean) => Promise<void>
  /** ¿Recibe un resumen de pendientes por correo? */
  emailReminders: boolean
  setEmailReminders: (value: boolean) => Promise<void>
}

export const SessionCtx = createContext<Session | null>(null)

export function useSession() {
  const v = useContext(SessionCtx)
  if (!v) throw new Error('useSession debe usarse dentro de <AuthGate>')
  return v
}
