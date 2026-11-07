import { Ellipsis, House, PiggyBank, Plus, ReceiptText, Store, type LucideIcon } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useFeatures } from '../lib/features'

const LEFT = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/movimientos', label: 'Movimientos', icon: ReceiptText },
]
const RIGHT = [
  { to: '/negocios', label: 'Negocios', icon: Store },
  { to: '/ahorro', label: 'Ahorro', icon: PiggyBank },
  { to: '/mas', label: 'Más', icon: Ellipsis },
]

function Tab({ to, label, icon: Icon, end }: { to: string; label: string; icon: LucideIcon; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 py-1 text-xs font-medium transition-colors ${
          isActive ? 'text-brand-soft' : 'text-muted'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${isActive ? 'bg-brand/15' : ''}`}>
            <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} />
          </span>
          {label}
        </>
      )}
    </NavLink>
  )
}

export function BottomNav() {
  const navigate = useNavigate()
  const { on } = useFeatures()
  return (
    <nav
      className="fixed inset-x-4 z-40 mx-auto flex max-w-md items-center rounded-full border border-line bg-elevated/90 px-2 shadow-2xl shadow-black/60 backdrop-blur-md"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
    >
      {LEFT.map((t) => (
        <Tab key={t.to} {...t} />
      ))}
      <button
        type="button"
        aria-label="Registrar movimiento"
        onClick={() => navigate('/nuevo')}
        className="-mt-6 mx-1 flex size-14 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/40 ring-4 ring-bg transition-transform active:scale-90"
      >
        <Plus size={28} strokeWidth={2.4} />
      </button>
      {RIGHT.filter((t) => t.to !== '/negocios' || on.business).map((t) => (
        <Tab key={t.to} {...t} />
      ))}
    </nav>
  )
}
