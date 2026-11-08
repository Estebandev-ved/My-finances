import type { Debt, Trail } from './db'

const DAY = 86_400_000

export interface DebtDue {
  debtId: number
  name: string
  /** Lo que toca pagar en este periodo por esta deuda */
  amount: number
  /** Lo que ya pagaste de eso en este periodo */
  paid: number
  /** Lo que falta */
  left: number
  /** Cuándo cae la cuota (null si la deuda no tiene día de pago: el monto es un estimado) */
  dueAt: number | null
  estimated: boolean
}

export interface DebtReserve {
  items: DebtDue[]
  /** Todo lo que toca pagar de deudas en el periodo */
  total: number
  /** Lo que aún falta por pagar */
  pending: number
}

/** El día `day` del mes `month` (0 a 11) del año `year`; el 31 se vuelve el último día de los meses cortos. */
const dueIn = (year: number, month: number, day: number) => new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()), 12).getTime()

/**
 * Cuánto hay que apartar para deudas en este periodo (mes, quincena o semana) y cuánto falta de eso.
 * - Cada deuda con cuota cuenta una vez si su día de pago cae dentro del periodo.
 * - Si no tiene día de pago, se estima la parte proporcional de su cuota mensual.
 * - Lo ya pagado sale de los pagos a deudas anotados (rastro 'debt-payment') dentro del periodo.
 */
export function debtReserve(debts: Debt[], payments: Pick<Trail, 'kind' | 'person' | 'amount' | 'date'>[], period: { start: number; end: number }): DebtReserve {
  const items: DebtDue[] = []
  const days = Math.max(1, Math.round((period.end - period.start) / DAY))
  for (const d of debts) {
    const fee = d.installment ?? 0
    if (d.owed <= 0 || fee <= 0 || d.installmentsLeft === 0) continue
    const amount = Math.min(fee, d.owed)

    let dueAt: number | null = null
    let due = amount
    let estimated = false
    if (d.dueDay) {
      // El día de pago puede caer en cualquiera de los meses que toca el periodo
      const from = new Date(period.start)
      const to = new Date(period.end - 1)
      for (let y = from.getFullYear(), m = from.getMonth(); y < to.getFullYear() || (y === to.getFullYear() && m <= to.getMonth()); m++) {
        if (m > 11) {
          m = 0
          y++
        }
        const at = dueIn(y, m, d.dueDay)
        if (at >= period.start && at < period.end) {
          dueAt = at
          break
        }
      }
      if (dueAt === null) continue // su cuota no cae en este periodo
    } else {
      estimated = true
      due = Math.round(amount * Math.min(1, days / 30))
    }

    const paid = payments.filter((p) => p.kind === 'debt-payment' && p.person === d.name && p.date >= period.start && p.date < period.end).reduce((s, p) => s + p.amount, 0)
    items.push({ debtId: d.id, name: d.name, amount: due, paid: Math.min(paid, due), left: Math.max(0, due - paid), dueAt, estimated })
  }
  items.sort((a, z) => (a.dueAt ?? Infinity) - (z.dueAt ?? Infinity))
  return { items, total: items.reduce((s, i) => s + i.amount, 0), pending: items.reduce((s, i) => s + i.left, 0) }
}

/**
 * Lo que queda libre después de apartar lo que falta de deudas (puede ser negativo: no alcanza para cubrirlas).
 * `free` es la plata libre de hoy (cuentas personales menos lo apartado en bolsillos).
 */
export const freeAfterDebts = (free: number, reserve: Pick<DebtReserve, 'pending'>) => Math.round(free - reserve.pending)

/** Lo que se puede gastar por día en lo que queda del periodo, ya descontadas las deudas por pagar (0 si no alcanza). */
export function perDayAfterDebts(perDay: number, daysLeft: number, reserve: Pick<DebtReserve, 'pending'>) {
  if (daysLeft <= 0) return 0
  return Math.max(0, (perDay * daysLeft - reserve.pending) / daysLeft)
}
