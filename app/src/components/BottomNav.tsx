import { Ellipsis, House, Map, PiggyBank, Plus, type LucideIcon } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'

const LEFT = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/mapa', label: 'Mapa', icon: Map },
]
const RIGHT = [
  { to: '/ahorro', label: 'Bolsillos', icon: PiggyBank },
  { to: '/mas', label: 'Más', icon: Ellipsis },
]

function Tab({ to, label, icon: Icon, end }: { to: string; label: string; icon: LucideIcon; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
          isActive ? 'text-brand-soft' : 'text-muted'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} />
          {label}
        </>
      )}
    </NavLink>
  )
}

/** Barra pegada abajo: 2 pestañas, botón central grande de maíz para anotar un gasto, 2 pestañas. */
export function BottomNav() {
  const navigate = useNavigate()
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-md items-center border-t border-line bg-surface/95 px-2 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {LEFT.map((t) => (
        <Tab key={t.to} {...t} />
      ))}
      <button
        type="button"
        aria-label="Anotar gasto"
        onClick={() => navigate('/nuevo')}
        className="-mt-7 mx-1 flex size-16 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/40 ring-4 ring-bg transition-transform active:scale-90"
      >
        <Plus size={32} strokeWidth={2.6} />
      </button>
      {RIGHT.map((t) => (
        <Tab key={t.to} {...t} />
      ))}
    </nav>
  )
}
