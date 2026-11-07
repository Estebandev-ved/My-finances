import type { Debt, Tx } from './db'

const DAY = 86_400_000
const MAX_MONTHS = 600

/** Próxima fecha de pago: el día elegido de este mes, o del siguiente si ya pasó (ajustado a meses cortos). */
export function nextDueDate(dueDay: number, now = Date.now()): number {
  const base = new Date(now)
  base.setHours(12, 0, 0, 0)
  const at = (offset: number) => {
    const y = base.getFullYear()
    const m = base.getMonth() + offset
    const last = new Date(y, m + 1, 0).getDate()
    return new Date(y, m, Math.min(dueDay, last), 12).getTime()
  }
  const today = new Date(now).setHours(12, 0, 0, 0)
  const thisMonth = at(0)
  return thisMonth >= today ? thisMonth : at(1)
}

export const daysUntil = (ts: number, now = Date.now()) => Math.round((ts - new Date(now).setHours(12, 0, 0, 0)) / DAY)

/** Fecha en que cae la cuota número `n` (1 = la próxima). */
export function dueDateOfInstallment(dueDay: number, n: number, now = Date.now()): number {
  const first = new Date(nextDueDate(dueDay, now))
  const y = first.getFullYear()
  const m = first.getMonth() + (n - 1)
  const last = new Date(y, m + 1, 0).getDate()
  return new Date(y, m, Math.min(dueDay, last), 12).getTime()
}

interface Sim {
  owed: number
  rate: number
  fee: number
}

const monthlyRate = (d: Debt) => (d.monthlyRate ?? 0) / 100

/**
 * Mes (1, 2, …) en que cada deuda queda en cero. Cada una paga su cuota; con un extra mensual (y lo que van
 * liberando las deudas ya pagadas) se ataca primero la de más interés. null = no termina.
 */
export function simulatePayoff(debts: Debt[], extra = 0): Map<number, number | null> {
  const live = new Map<number, Sim>()
  for (const d of debts) if (d.owed > 0) live.set(d.id, { owed: d.owed, rate: monthlyRate(d), fee: d.installment ?? 0 })
  const done = new Map<number, number | null>()
  for (const d of debts) if (d.owed <= 0) done.set(d.id, 0)
  const rollover = extra > 0
  let freed = 0

  for (let month = 1; month <= MAX_MONTHS && live.size > 0; month++) {
    for (const s of live.values()) s.owed *= 1 + s.rate
    let spare = rollover ? extra + freed : 0
    const finished: number[] = []
    for (const [id, s] of live) {
      const pay = Math.min(s.fee, s.owed)
      s.owed -= pay
      if (s.owed <= 0.5) {
        if (rollover) spare += s.fee - pay
        finished.push(id)
      }
    }
    const order = [...live.entries()].filter(([, s]) => s.owed > 0.5).sort((a, z) => z[1].rate - a[1].rate || a[1].owed - z[1].owed)
    for (const [id, s] of order) {
      if (spare <= 0) break
      const pay = Math.min(spare, s.owed)
      s.owed -= pay
      spare -= pay
      if (s.owed <= 0.5) finished.push(id)
    }
    for (const id of finished) {
      const s = live.get(id)
      if (!s) continue
      done.set(id, month)
      live.delete(id)
      freed += s.fee
    }
  }
  for (const id of live.keys()) done.set(id, null)
  return done
}

export interface DebtPlan {
  /** Cuotas que faltan para esa deuda con lo que ya pagas (null = no se puede calcular o no termina) */
  months: number | null
  /** Por qué no hay cálculo */
  reason?: 'no-fee' | 'never'
  /** Fecha estimada de la última cuota */
  endsAt?: number
  /** Total que falta pagar en cuotas (aprox.) */
  totalToPay?: number
  /** Parte de lo que pagarás que son intereses (aprox.) */
  interest?: number
}

/** Cuándo termina cada deuda solo con su cuota normal. */
export function planDebt(d: Debt, sim: Map<number, number | null>, now = Date.now()): DebtPlan {
  if (d.owed <= 0) return { months: 0 }
  const months = d.installmentsLeft && d.installmentsLeft > 0 ? d.installmentsLeft : (sim.get(d.id) ?? null)
  if (!d.installment) return d.installmentsLeft ? { months, ...(d.dueDay ? { endsAt: dueDateOfInstallment(d.dueDay, months ?? 1, now) } : {}) } : { months: null, reason: 'no-fee' }
  if (months === null) return { months: null, reason: 'never' }
  const totalToPay = d.installment * months
  return { months, totalToPay: Math.max(totalToPay, d.owed), interest: Math.max(0, totalToPay - d.owed), ...(d.dueDay ? { endsAt: dueDateOfInstallment(d.dueDay, months, now) } : { endsAt: now + months * 30.4 * DAY }) }
}

/** Lo que te sobra al mes: ingresos y ventas menos gastos de los últimos 90 días, dividido en 3. Nunca negativo. */
export function monthlySurplus(txs: Tx[], now = Date.now()): number {
  const from = now - 90 * DAY
  let net = 0
  for (const t of txs) {
    if (t.date < from || t.date > now) continue
    net += t.type === 'expense' ? -t.amount : t.amount
  }
  return Math.max(0, Math.round(net / 3 / 1000) * 1000)
}

export interface DebtAnalysis {
  /** Meses hasta quedar libre con solo las cuotas normales (null = alguna deuda sin cuota o que no termina) */
  baseMonths: number | null
  /** Meses con el extra */
  extraMonths: number | null
  /** Meses que te ahorras con el extra */
  saved: number | null
  /** Cuota mensual total que pagas hoy */
  monthlyTotal: number
  /** Deudas sin cuota definida, que no entran al cálculo */
  missing: number
}

export function analyzeDebts(debts: Debt[], extra: number): DebtAnalysis {
  const open = debts.filter((d) => d.owed > 0)
  const withFee = open.filter((d) => d.installment && d.installment > 0)
  const sim0 = simulatePayoff(withFee, 0)
  const simX = extra > 0 ? simulatePayoff(withFee, extra) : sim0
  // Cuotas que dicen faltar mandan sobre el cálculo; el extra nunca alarga una deuda
  const baseOf = (d: Debt) => (d.installmentsLeft && d.installmentsLeft > 0 ? d.installmentsLeft : (sim0.get(d.id) ?? null))
  const finish = (pick: (d: Debt) => number | null) => {
    let max = 0
    for (const d of withFee) {
      const v = pick(d)
      if (v === null) return null
      max = Math.max(max, v)
    }
    return max
  }
  const base = finish(baseOf)
  const more = finish((d) => {
    const b = baseOf(d)
    const x = simX.get(d.id) ?? null
    return b === null ? x : x === null ? b : Math.min(b, x)
  })
  return {
    baseMonths: base,
    extraMonths: more,
    saved: base !== null && more !== null ? Math.max(0, base - more) : null,
    monthlyTotal: withFee.reduce((s, d) => s + (d.installment ?? 0), 0),
    missing: open.length - withFee.length,
  }
}

/** "3 meses", "1 año y 2 meses" */
export function formatMonths(n: number): string {
  if (n < 12) return n === 1 ? '1 mes' : `${n} meses`
  const y = Math.floor(n / 12)
  const m = n % 12
  return `${y === 1 ? '1 año' : `${y} años`}${m ? ` y ${m === 1 ? '1 mes' : `${m} meses`}` : ''}`
}
