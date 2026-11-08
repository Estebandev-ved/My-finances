import { BarChart3, Bitcoin, Boxes, Castle, LifeBuoy, Lightbulb, Wallet, Calculator, Dices, Film, Gift, Gem, Tags, ChevronRight, Link2, LogOut, PieChart, Repeat, Settings as SettingsIcon, ShieldCheck, Snowflake, Sparkles, Star, Swords, Target, TrendingUp, Trophy, UserRound, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/Character'
import { UserAvatar } from '../components/UserAvatar'
import { useAvatar } from '../lib/avatar'
import { useGame } from '../lib/game'
import { ReloadButton } from '../components/ReloadButton'
import { SubPage } from '../components/SubPage'
import { useAuth } from '../lib/auth'
import { pushBackup } from '../lib/cloud'
import { useFeatures, type FeatureId } from '../lib/features'
import { useSession } from '../lib/session'
import { useReminders } from '../lib/reminders'
import { GroupGoals } from './GroupGoals'
import { Goals } from './GoalsSection'


const TILE_FEATURE: Record<string, FeatureId> = {
  '/mas/metas': 'goals',
  '/mas/presupuesto': 'budget',
  '/mas/recurrentes': 'recurring',
  '/mas/inventario': 'business',
  '/mas/reportes': 'reports',
}

type Kind = 'supply' | 'budget' | 'recurring' | 'debt'
interface Item {
  to: string
  label: string
  hint: string
  icon: LucideIcon
  kind?: Kind
}

const MONEY: Item[] = [
  { to: '/mas/presupuesto', label: 'Presupuesto', hint: 'Bolsillos y topes', icon: PieChart, kind: 'budget' },
  { to: '/mas/metas', label: 'Metas', hint: 'Tuyas y en grupo', icon: Target },
  { to: '/mas/enfriador', label: 'Enfriador', hint: 'Piénsalo antes de comprar', icon: Snowflake },
  { to: '/mas/ingresos', label: 'Mi ingreso', hint: 'Cómo te entra la plata', icon: Wallet },
  { to: '/mas/recurrentes', label: 'Recurrentes', hint: 'Tu mesada y pagos fijos, solos', icon: Repeat, kind: 'recurring' },
  { to: '/mas/patrimonio', label: 'Patrimonio', hint: 'Cosas, deudas y cuotas', icon: Gem, kind: 'debt' },
  { to: '/mas/categorias', label: 'Categorías', hint: 'Ponles tus nombres', icon: Tags },
]

const LEARN: Item[] = [
  { to: '/mas/reportes', label: 'Reportes', hint: 'Resumen y exportar', icon: BarChart3 },
  { to: '/resumen', label: 'Mi semana', hint: 'Tu resumen en 5 datos', icon: Film },
  { to: '/mas/simulador', label: 'Simulador', hint: 'Cuándo llegas a tu meta', icon: Calculator },
  { to: '/mas/mercado', label: 'Mercado', hint: 'Aprende antes de invertir', icon: TrendingUp },
]

const PLAY: Item[] = [
  { to: '/mas/logros', label: 'Logros', hint: 'Nivel, racha y lecciones', icon: Trophy },
  { to: '/mas/mundo', label: 'Mi mundo', hint: 'Crece con tu patrimonio', icon: Castle },
  { to: '/mas/retos', label: 'Retos', hint: 'Compite con tus amigos', icon: Swords },
  { to: '/mas/avatar', label: 'Mi avatar', hint: 'Tu personaje, a tu estilo', icon: UserRound },
  { to: '/mas/juego', label: 'Adivina', hint: 'Mini juego semanal', icon: Dices },
]

const APP: Item[] = [
  { to: '/mas/novedades', label: 'Novedades', hint: 'Qué hay de nuevo', icon: Gift },
  { to: '/mas/ideas', label: 'Buzón de ideas', hint: 'Propón y vota lo que quieres', icon: Lightbulb },
  { to: '/mas/resena', label: 'Mi reseña', hint: 'Cuéntanos cómo te ha parecido la app', icon: Star },
  { to: '/mas/ayuda', label: 'Ayuda y comentarios', hint: 'Reporta un problema o pregunta', icon: LifeBuoy },
  { to: '/mas/ajustes', label: 'Ajustes', hint: 'Cuenta, bloqueo, privacidad, apariencia', icon: SettingsIcon },
]

const ADVANCED: Item[] = [
  { to: '/mas/inventario', label: 'Inventario', hint: 'Insumos y productos', icon: Boxes, kind: 'supply' },
  { to: '/mas/historial', label: 'Verificar mi historial', hint: 'Comprueba que nadie tocó lo que anotaste', icon: ShieldCheck },
  { to: '/mas/cripto', label: 'Mi cripto', hint: 'Tu saldo en wallet (modo prueba)', icon: Bitcoin },
  { to: '/mas/insignias', label: 'Insignias en cadena', hint: 'Opcional: tus logros como recuerdo digital', icon: Link2 },
]

/** Menú de "Más": tu perfil, el Coach destacado y todo lo demás en grupos de filas iguales. */
export function More() {
  const { isAdmin } = useAuth()
  const { on } = useFeatures()
  const reminders = useReminders()
  const { cfg } = useAvatar()
  const game = useGame()
  const { name } = useSession()
  const badge = (kind?: Kind) => (kind ? reminders.filter((r) => r.kind === kind && r.level !== 'info').length : 0)
  const visible = (list: Item[]) => list.filter(({ to }) => !TILE_FEATURE[to] || on[TILE_FEATURE[to]])

  const advanced = visible(ADVANCED)
  const advancedAlerts = advanced.reduce((s, i) => s + badge(i.kind), 0)

  return (
    <div className="space-y-6">
      <header className="rise">
        <h1 className="font-display text-2xl font-bold">Más</h1>
        <p className="text-sm text-muted">Todo lo demás de tu plata</p>
      </header>

      <Link to="/mas/perfil" className="t-ink-line hero-card rise flex items-center gap-3 p-3.5">
        <UserAvatar config={cfg} size={52} level={game?.level ?? 1} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-base font-bold">{name}</span>
          <span className="block text-xs text-muted">{game ? `Nivel ${game.level} · ${game.streak} d de racha` : 'Mi perfil'} · ver mis estadísticas</span>
        </span>
        <ChevronRight size={18} className="text-muted" />
      </Link>

      <Link to="/mas/coach" className="t-ink rise flex items-center gap-3 p-3.5">
        <Avatar name="rufo" size={44} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 font-display text-base font-bold">
            <Sparkles size={15} className="text-brand-soft" /> Coach
          </span>
          <span className="block text-xs text-muted">Consejos con tus números</span>
        </span>
        <ChevronRight size={18} className="text-muted" />
      </Link>

      <Section title="Mi plata" items={visible(MONEY)} badge={badge} />
      <Section title="Entender y crecer" items={visible(LEARN)} badge={badge} />
      <Section title="Jugar y compartir" items={PLAY} badge={badge} />
      <Section title="La app" items={APP} badge={badge} />

      {advanced.length > 0 && (
        <details className="group rise">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg border border-line px-3.5 py-3 text-sm font-semibold text-muted active:bg-elevated">
            <span>Avanzado</span>
            <span className="flex items-center gap-2">
              {advancedAlerts > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-warn text-xs font-bold text-bg">{advancedAlerts}</span>}
              <ChevronRight size={16} className="transition-transform group-open:rotate-90" />
            </span>
          </summary>
          <div className="mt-3">
            <Rows items={advanced} badge={badge} />
          </div>
        </details>
      )}

      {isAdmin && (
        <Link to="/admin" className="t-bar t-bar-warn flex items-center gap-3 p-4">
          <ShieldCheck size={22} className="text-brand-soft" />
          <span className="flex-1">
            <span className="block font-display text-base font-bold">Panel de admin</span>
            <span className="block text-xs text-muted">Estadísticas, cupos, reportes y amigos</span>
          </span>
          <ChevronRight size={18} className="text-muted" />
        </Link>
      )}

      <ReloadButton />
      <SignOutRow />
    </div>
  )
}

function Section({ title, items, badge }: { title: string; items: Item[]; badge: (k?: Kind) => number }) {
  if (items.length === 0) return null
  return (
    <section className="rise">
      <h2 className="h-mark mb-3 font-display text-sm font-bold">{title}</h2>
      <Rows items={items} badge={badge} />
    </section>
  )
}

/** Filas con línea divisoria dentro de una sola caja: todas iguales. */
function Rows({ items, badge }: { items: Item[]; badge: (k?: Kind) => number }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
      {items.map(({ to, label, hint, icon: Icon, kind }) => {
        const n = badge(kind)
        return (
          <li key={to}>
            <Link to={to} className="flex min-h-[56px] items-center gap-3 px-3.5 py-2.5 active:bg-elevated">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-elevated text-brand-soft">
                <Icon size={18} strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight">{label}</span>
                <span className="block text-xs leading-snug text-muted">{hint}</span>
              </span>
              {n > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-warn text-xs font-bold text-bg">{n}</span>}
              <ChevronRight size={16} className="shrink-0 text-muted" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Cerrar sesión a un toque, con confirmación. Antes de salir se sube lo último a la nube. */
function SignOutRow() {
  const { signOut } = useAuth()
  const session = useSession()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!confirm) {
    return (
      <button onClick={() => setConfirm(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 text-sm font-semibold text-muted active:bg-elevated">
        <LogOut size={16} /> Cerrar sesión
      </button>
    )
  }
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-3 text-sm">
      <span className="flex-1">¿Cerrar sesión?</span>
      <button onClick={() => setConfirm(false)} disabled={busy} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
        No
      </button>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await pushBackup(session.uid, session.name, session.email, session.share)
          } finally {
            await signOut()
          }
        }}
        className="rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
      >
        {busy ? 'Saliendo…' : 'Salir'}
      </button>
    </div>
  )
}

export function GoalsPage() {
  return (
    <SubPage title="Metas">
      <Goals />
      <GroupGoals />
    </SubPage>
  )
}
