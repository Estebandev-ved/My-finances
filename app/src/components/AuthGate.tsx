import type { User } from 'firebase/auth'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../lib/auth'
import { refreshPush } from '../lib/push'
import { noteComeback } from '../lib/comeback'
import { bootstrapLocalData, loadProfile, saveConsent, setEmailReminders as saveEmail, setShare as saveShare, startSync } from '../lib/cloud'
import { db } from '../lib/db'
import { featuresChosen, keepEverything } from '../lib/features'
import { isMember } from '../lib/members'
import { SessionCtx, type Session } from '../lib/session'
import { Consent } from '../pages/Consent'
import { Invite } from '../pages/Invite'
import { Login } from '../pages/Login'
import { Onboarding } from '../pages/Onboarding'
import { markChangelogSeen } from '../lib/changelog'
import { Character } from './Character'
import { LoadingScene } from './LoadingScene'
import { LockGate } from './LockGate'

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-bg px-8 text-center">{children}</div>
}

/** Deja pasar solo a quien inició sesión y ya decidió qué comparte; mantiene el respaldo en la nube al día. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth()
  if (!ready) {
    return (
      <Centered>
        <Character name="rufo" className="w-28 rounded-3xl opacity-80" />
      </Centered>
    )
  }
  if (!user) return <Login />
  return (
    <Signed key={user.uid} user={user}>
      {children}
    </Signed>
  )
}

type Phase = 'boot' | 'invite' | 'consent' | 'ready' | 'error'

function Signed({ user, children }: { user: User; children: React.ReactNode }) {
  const { isAdmin } = useAuth()
  const [phase, setPhase] = useState<Phase>('boot')
  const [share, setShareState] = useState(false)
  const [emailReminders, setEmailState] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [setup, setSetup] = useState<'check' | 'needed' | 'done'>('check')
  const name = user.displayName || (user.email ?? 'Amigo').split('@')[0]
  const email = user.email ?? ''

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        // Solo entran quienes canjearon una invitación (el admin verificado entra directo)
        if (!isAdmin && !(await isMember(user.uid))) {
          if (!cancelled) setPhase('invite')
          return
        }
        await bootstrapLocalData(user.uid)
        const profile = await loadProfile(user.uid)
        if (cancelled) return
        // Sin perfil, o con un perfil que eligió "privado" antes de que aceptar fuera obligatorio: vuelve a los términos
        if (!profile || !profile.shareStats) setPhase('consent')
        else {
          setShareState(profile.shareStats)
          setEmailState(!!profile.emailReminders)
          // Regalo de regreso: se mide con la última vez que abrió la app, antes de que startSync la actualice
          noteComeback(profile.lastSeen?.toMillis?.(), Date.now())
          setPhase('ready')
        }
      } catch {
        if (!cancelled) setPhase('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user.uid, attempt, isAdmin])

  // Bienvenida: quien ya tiene datos conserva todo activo; quien empieza de cero elige cómo usarla
  useEffect(() => {
    if (phase !== 'ready') return
    // oxlint-disable-next-line react/set-state-in-effect -- depende de lo guardado en el dispositivo, que solo se puede leer aquí
    if (featuresChosen()) return setSetup('done')
    let cancelled = false
    void (async () => {
      const hasData = (await db.transactions.count()) + (await db.loans.count()) + (await db.goals.count()) > 0
      if (cancelled) return
      if (hasData) keepEverything()
      setSetup(hasData ? 'done' : 'needed')
    })()
    return () => {
      cancelled = true
    }
  }, [phase])

  const identity = useRef({ name, email, share, emailReminders })
  useEffect(() => {
    identity.current = { name, email, share, emailReminders }
  })

  useEffect(() => {
    if (phase !== 'ready') return
    void refreshPush(user.uid)
    return startSync(user.uid, () => identity.current)
  }, [phase, user.uid])

  const setShare = useCallback(
    async (value: boolean) => {
      await saveShare(user.uid, name, email, value, emailReminders)
      setShareState(value)
    },
    [user.uid, name, email, emailReminders],
  )

  const setEmailReminders = useCallback(
    async (value: boolean) => {
      await saveEmail(user.uid, name, email, value, share)
      setEmailState(value)
    },
    [user.uid, name, email, share],
  )

  const session = useMemo<Session>(() => ({ uid: user.uid, name, email, share, setShare, emailReminders, setEmailReminders }), [user.uid, name, email, share, setShare, emailReminders, setEmailReminders])

  if (phase === 'boot') {
    return (
      <Centered>
        <LoadingScene kind="sync" label="Cargando tus datos…" />
      </Centered>
    )
  }

  if (phase === 'error') {
    return (
      <Centered>
        <Character name="rufo" className="w-28 rounded-3xl opacity-80" />
        <p className="max-w-xs text-sm text-muted">Necesito internet la primera vez que entras. Revisa tu conexión e inténtalo de nuevo.</p>
        <button onClick={() => (setPhase('boot'), setAttempt((n) => n + 1))} className="rounded-2xl bg-brand px-6 py-3 font-display font-bold text-white">
          Reintentar
        </button>
      </Centered>
    )
  }

  if (phase === 'invite') {
    return (
      <Invite
        uid={user.uid}
        name={name}
        email={email}
        onJoined={() => {
          setPhase('boot')
          setAttempt((n) => n + 1)
        }}
      />
    )
  }

  if (phase === 'consent') {
    return (
      <Consent
        name={name}
        onChoose={async (value, mail) => {
          await saveConsent(user.uid, name, email, value, mail)
          setShareState(value)
          setEmailState(mail)
          setPhase('ready')
        }}
      />
    )
  }

  if (setup === 'check') {
    return (
      <Centered>
        <Character name="rufo" className="w-28 rounded-3xl opacity-80" />
      </Centered>
    )
  }

  if (setup === 'needed') return <Onboarding
        name={name}
        onDone={() => {
          // Quien arma la app por primera vez ya ve todo nuevo: no necesita el aviso de novedades
          markChangelogSeen()
          setSetup('done')
        }}
      />

  return (
    <SessionCtx.Provider value={session}>
      <LockGate>{children}</LockGate>
    </SessionCtx.Provider>
  )
}
