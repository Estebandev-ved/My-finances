import { useEffect } from 'react'
import { startLedger } from '../lib/anchor'
import { startChallengeSync } from '../lib/challenges'
import { syncFounder } from '../lib/founder'
import { refreshRate } from '../lib/rates'
import { runRecurring } from '../lib/recurring'
import { useSession } from '../lib/session'

const RATE_EVERY = 5 * 60_000

/** Tareas automáticas mientras la app está abierta: anotar recurrentes y actualizar el precio del USDT. */
export function AppEffects() {
  const { uid, name } = useSession()

  // Mi número en los retos entre amigos se mantiene al día solo
  useEffect(() => startChallengeSync(uid, name), [uid, name])
  useEffect(() => void syncFounder(uid), [uid])
  useEffect(() => {
    if (uid) void startLedger(uid)
  }, [uid])

  useEffect(() => {
    const tick = () => {
      void runRecurring()
      void refreshRate()
    }
    tick()
    const onVisible = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(() => document.visibilityState === 'visible' && tick(), RATE_EVERY)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [])
  return null
}
