import {
  BellDot,
  Castle,
  Bug,
  Lightbulb,
  MessageCircleHeart,
  MessageCircleReply,
  ThumbsUp,
  Calculator,
  CalendarClock,
  ChartColumn,
  ClipboardPaste,
  Clock,
  Coins,
  Film,
  Hourglass,
  PawPrint,
  PiggyBank,
  Repeat,
  SunMoon,
  Sparkles,
  Star,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  UserRound,
  Users,
  Vibrate,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { markChangelogSeen, unseenReleases, type Release } from '../lib/changelog'
import { featuresChosen } from '../lib/features'
import { Sheet } from './Sheet'

/** Los iconos de las novedades (la clave se escribe en changelog.ts). */
const ICONS: Record<string, LucideIcon> = {
  film: Film,
  target: Target,
  calculator: Calculator,
  repeat: Repeat,
  users: Users,
  theme: SunMoon,
  vibrate: Vibrate,
  paw: PawPrint,
  hourglass: Hourglass,
  bell: BellDot,
  sparkles: Sparkles,
  avatar: UserRound,
  trophy: Trophy,
  swords: Swords,
  coins: Coins,
  paste: ClipboardPaste,
  star: Star,
  wallet: Wallet,
  calendar: CalendarClock,
  clock: Clock,
  trend: TrendingUp,
  piggy: PiggyBank,
  chart: ChartColumn,
  fix: Wrench,
  world: Castle,
  bug: Bug,
  bulb: Lightbulb,
  pulse: MessageCircleHeart,
  reply: MessageCircleReply,
  thumbs: ThumbsUp,
}

const dateFmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' })

/** "2026-10-27" → "27 de octubre de 2026" (mediodía de Colombia, para que la zona horaria no mueva el día). */
export const formatReleaseDate = (iso: string) => dateFmt.format(new Date(`${iso}T12:00:00-05:00`))

/** Una versión con sus novedades explicadas. `onGo` se llama al tocar "Probar". */
export function ReleaseView({ release, onGo }: { release: Release; onGo?: () => void }) {
  const navigate = useNavigate()
  return (
    <section>
      <h3 className="font-display text-base font-bold leading-tight">{release.title}</h3>
      <p className="text-xs text-muted">{formatReleaseDate(release.date)}</p>
      <p className="mt-1.5 text-sm text-ink/85">{release.intro}</p>
      <ul className="mt-3 space-y-2.5">
        {release.items.map((it) => (
          <li key={it.title} className="flex gap-3 rounded-2xl border border-line bg-elevated p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand-soft" aria-hidden>
              {(() => {
                const Icon = ICONS[it.icon] ?? Sparkles
                return <Icon size={19} strokeWidth={1.9} />
              })()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-tight">{it.title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-muted">{it.body}</span>
              {it.to && (
                <button
                  onClick={() => {
                    markChangelogSeen()
                    onGo?.()
                    navigate(it.to!)
                  }}
                  className="mt-1.5 text-xs font-semibold text-brand-soft"
                >
                  Probar →
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Tras una actualización muestra una sola vez qué hay de nuevo. A quien apenas se está armando la app
 * (primera vez) no se le muestra: ya lo ve todo nuevo.
 */
export function WhatsNewHost() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    // Quien nunca ha elegido cómo usar la app está en su bienvenida; no se le interrumpe
    if (!featuresChosen() || unseenReleases().length === 0) return
    const t = window.setTimeout(() => setOpen(true), 1400)
    return () => window.clearTimeout(t)
  }, [])

  if (!open) return null
  const close = () => {
    markChangelogSeen()
    setOpen(false)
  }
  const list = unseenReleases()

  return (
    <Sheet title="¡Novedades en Myfinance!" onClose={close}>
      <div className="space-y-6">
        {list.map((r) => (
          <ReleaseView key={r.id} release={r} onGo={() => setOpen(false)} />
        ))}
      </div>
      <button onClick={close} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white active:scale-[0.98]">
        ¡Entendido!
      </button>
      <p className="mt-2 text-center text-xs text-muted">Las novedades siempre están en Más → Novedades.</p>
    </Sheet>
  )
}
