import { CalendarClock, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CoachReport } from '../lib/coach'
import { perDayAfterDebts } from '../lib/debtReserve'
import { formatCop } from '../lib/format'
import { cycleOf, useIncome } from '../lib/income'
import { Ticket } from './Ticket'
import { nowMs } from '../lib/clock'

const DAY = 86_400_000

/**
 * En el inicio: cuánto falta para tu próximo pago y cuánto puedes gastar por día para llegar.
 * Quien aún no contó cómo le entra la plata ve una invitación a hacerlo.
 */
export function PayCycleCard({ coach, debtPending = 0 }: { coach: CoachReport | undefined; debtPending?: number }) {
  const profile = useIncome()

  if (!profile.chosen) {
    return (
      <Link to="/mas/ingresos" className="rise t-bar flex items-center gap-3 p-3.5 active:scale-[0.99]">
        <Wallet size={22} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-tight">Cuéntanos cómo te entra la plata</span>
          <span className="block text-xs text-muted">Sueldo, mesada, rebusque, negocio… y armamos todo a tu manera.</span>
        </span>
      </Link>
    )
  }

  const cycle = cycleOf(profile)
  if (!cycle.hasPayday) return null
  const toNext = Math.max(0, Math.round((cycle.end - nowMs()) / DAY))
  // Lo que se puede gastar por día ya descuenta lo que falta por pagar de deudas en este periodo
  const perDay = coach?.enough && coach.perDay !== null && coach.daysLeft > 0 ? perDayAfterDebts(coach.perDay, coach.daysLeft, { pending: debtPending }) : null
  const payday = cycle.dayIn === 1

  return (
    <Link to="/mas/ingresos" className="rise block active:scale-[0.99]">
      <Ticket stub={<CalendarClock size={26} strokeWidth={1.8} />}>
        <span className="block text-sm font-semibold leading-tight">{payday ? '¡Hoy es día de pago!' : toNext === 1 ? 'Mañana te llega la plata' : `Tu próximo pago en ${toNext} días`}</span>
        <span className="block text-xs text-muted">{payday ? 'Reparte lo que te llega: toca para ver cómo.' : perDay !== null ? (Math.round(perDay / 1000) * 1000 > 0 ? `Puedes gastar unos ${formatCop(Math.round(perDay / 1000) * 1000)} por día y llegar bien.` : 'Este ciclo quedó apretado, y está bien: lo que cuenta es seguir anotando.') : cycle.label}</span>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
          <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${Math.round((cycle.dayIn / cycle.days) * 100)}%` }} />
        </div>
      </Ticket>
    </Link>
  )
}
