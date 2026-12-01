import { MailWarning } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { todayIso } from '../lib/clock'
import { useGame, useSavedGame } from '../lib/game'
import { navDirection, type NavDirection } from '../lib/navDirection'
import { screenOf, startUsageTracking } from '../lib/usage'
import { BottomNav } from './BottomNav'
import { OfflineBanner } from './OfflineBanner'
import { UndoToast } from './UndoToast'
import { UpdateBanner } from './UpdateBanner'
import { WhatsNewHost } from './WhatsNew'

/** Aviso mientras el correo no esté verificado (el admin lo necesita para ver el panel). */
function VerifyBanner() {
  const { user, resendVerification, refreshUser } = useAuth()
  const [msg, setMsg] = useState('')
  if (!user || user.emailVerified) return null

  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-warn/40 bg-warn/10 p-3 text-xs">
      <MailWarning size={18} className="mt-0.5 shrink-0 text-warn" />
      <div className="flex-1">
        <p>
          Verifica tu correo: te enviamos un enlace a <b>{user.email}</b>.
        </p>
        <div className="mt-1.5 flex gap-4 font-semibold">
          <button
            onClick={async () => {
              await resendVerification().then(() => setMsg('Enviado de nuevo.')).catch(() => setMsg('Espera un momento antes de reenviar.'))
            }}
          >
            Reenviar
          </button>
          <button
            onClick={async () => {
              await refreshUser()
              setMsg('Revisado.')
            }}
          >
            Ya lo verifiqué
          </button>
          {msg && <span className="font-normal text-muted">{msg}</span>}
        </div>
      </div>
    </div>
  )
}

const WELCOME = 'myfinance:welcome-day'

export function Layout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  // Dirección del cambio de pantalla, calculada al cambiar la ruta (patrón "estado del render anterior")
  const [nav, setNav] = useState<{ path: string; dir: NavDirection }>({ path: pathname, dir: 'fade' })
  if (nav.path !== pathname) setNav({ path: pathname, dir: navDirection(nav.path, pathname) })
  const game = useGame()
  const saved = useSavedGame()
  // Primera vez del día que abre la app: directo a las misiones (una sola vez; con "Saltar por hoy" vuelve al Inicio)
  useEffect(() => {
    if (pathname !== '/' || !game || game.firstTxAt === null) return
    const day = todayIso()
    if (saved.pathDay === day) return
    try {
      if (localStorage.getItem(WELCOME) === day) return
      localStorage.setItem(WELCOME, day)
    } catch {
      return
    }
    navigate('/mapa?hoy=1', { replace: true })
  }, [pathname, game, saved.pathDay, navigate])
  const screen = useRef(screenOf(pathname))
  useEffect(() => {
    screen.current = screenOf(pathname)
  }, [pathname])
  useEffect(() => startUsageTracking(() => screen.current), [])
  return (
    <div className="mx-auto min-h-dvh w-full max-w-md px-4 pb-36" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}>
      <UpdateBanner />
      <OfflineBanner />
      <VerifyBanner />
      <div key={pathname} className={nav.dir === 'forward' ? 'page-forward' : nav.dir === 'back' ? 'page-back' : 'page-in'}>
        <Outlet />
      </div>
      <WhatsNewHost />
      <UndoToast />
      <BottomNav />
    </div>
  )
}
