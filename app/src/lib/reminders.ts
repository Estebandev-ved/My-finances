import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { daysUntil, nextDueDate } from './debts'
import { db } from './db'
import { readFeatures, useFeatures } from './features'
import { formatCop } from './format'
import { isGoalDone } from './goalsAssistant'
import { summarize } from './pockets'
import { creditLeft } from './business'
import { salesReminders } from './businessDay'
import { accruedInterest } from './savings'

const DAY = 86_400_000

export interface Reminder {
  id: string
  kind: 'loan' | 'credit' | 'budget' | 'supply' | 'recurring' | 'debt' | 'goal' | 'sales'
  /** late = vencido, soon = muy pronto, info = para tener en cuenta */
  level: 'late' | 'soon' | 'info'
  title: string
  detail: string
  /** Pantalla a la que lleva */
  to: string
  /** Si lleva fuera de la app (por ejemplo al link de compra de una meta cumplida) */
  href?: string
}

const ORDER = { late: 0, soon: 1, info: 2 } as const

/** Todo lo que merece tu atención hoy: cobros, fiados viejos, presupuestos, insumos y movimientos por venir. */
export async function computeReminders(now = Date.now()): Promise<Reminder[]> {
  const [loans, credits, pockets, supplies, recurring, txs, debts, goals, businesses] = await Promise.all([
    db.loans.toArray(),
    db.credits.toArray(),
    db.pockets.toArray(),
    db.supplies.toArray(),
    db.recurring.toArray(),
    db.transactions.toArray(),
    db.debts.toArray(),
    db.goals.toArray(),
    db.businesses.toArray(),
  ])
  const out: Reminder[] = []
  const f = readFeatures()

  // Meta cumplida con link de compra: te recuerda y te lleva directo hasta que marques que ya la compraste
  for (const g of f.goals ? goals : []) {
    if (!isGoalDone(g) || !g.link || g.purchasedAt) continue
    out.push({ id: `goal-${g.id}`, kind: 'goal', level: 'soon', title: `¡Lograste "${g.name}"!`, detail: 'Ya tienes la plata: toca para ir a comprarlo', to: '/mas/metas', href: g.link })
  }

  for (const l of f.loans ? loans : []) {
    const days = Math.ceil((l.nextDue - now) / DAY)
    if (days > 3) continue
    out.push({
      id: `loan-${l.id}`,
      kind: 'loan',
      level: days < 0 ? 'late' : 'soon',
      title: days < 0 ? `Cobro vencido: ${l.person}` : days === 0 ? `Hoy cobras a ${l.person}` : `Cobras a ${l.person} en ${days} d`,
      detail: `Rendimiento por cobrar: ${formatCop(accruedInterest(l, now))}`,
      to: '/ahorro',
    })
  }

  for (const d of debts) {
    if (d.owed <= 0 || !d.dueDay) continue
    const days = daysUntil(nextDueDate(d.dueDay, now), now)
    if (days > 3) continue
    out.push({
      id: `debt-${d.id}`,
      kind: 'debt',
      level: days <= 1 ? 'late' : 'soon',
      title: days === 0 ? `Hoy pagas ${d.name}` : days === 1 ? `Mañana pagas ${d.name}` : `Pagas ${d.name} en ${days} d`,
      detail: d.installment ? `Cuota de ${formatCop(d.installment)}${d.installmentsLeft ? ` · faltan ${d.installmentsLeft}` : ''}` : `Debes ${formatCop(d.owed)}`,
      to: '/mas/patrimonio',
    })
  }

  for (const c of f.business ? credits : []) {
    if (c.paidAt) continue
    const days = Math.floor((now - c.date) / DAY)
    if (days < 7) continue
    out.push({ id: `credit-${c.id}`, kind: 'credit', level: days >= 14 ? 'late' : 'soon', title: `${c.person} te debe ${formatCop(creditLeft(c))}`, detail: `Fiado de hace ${days} días`, to: '/negocios' })
  }

  if (f.budget) {
    for (const st of summarize(pockets, txs, [], now).spend) {
      if (!st.pocket.limit || st.pct < 80) continue
      out.push({
        id: `pocket-${st.pocket.id}`,
        kind: 'budget',
        level: st.pct >= 100 ? 'late' : 'soon',
        title: st.pct >= 100 ? `Te pasaste en ${st.pocket.name}` : `${st.pocket.name} va al ${Math.round(st.pct)}% del tope`,
        detail: `${formatCop(st.spent)} de ${formatCop(st.pocket.limit)} ${st.pocket.period === 'half' ? 'esta quincena' : 'este mes'}`,
        to: '/mas/presupuesto',
      })
    }
  }

  for (const s of f.business ? supplies : []) {
    if (s.stock > s.minStock) continue
    out.push({ id: `supply-${s.id}`, kind: 'supply', level: s.stock <= 0 ? 'late' : 'soon', title: s.stock <= 0 ? `Se acabó ${s.name}` : `Se está acabando ${s.name}`, detail: `Quedan ${s.stock} ${s.unit} (mínimo ${s.minStock})`, to: '/mas/inventario' })
  }

  for (const r of f.recurring ? recurring : []) {
    if (!r.active) continue
    const days = Math.ceil((r.nextRun - now) / DAY)
    if (days < 0 || days > 3) continue
    out.push({ id: `rec-${r.id}`, kind: 'recurring', level: 'info', title: days <= 0 ? `Hoy se anota: ${r.name}` : `En ${days} d se anota: ${r.name}`, detail: `${r.type === 'income' ? '+' : '−'}${formatCop(r.amount)}`, to: '/mas/recurrentes' })
  }

  if (f.business) out.push(...salesReminders(businesses, txs, now))

  return out.sort((a, z) => ORDER[a.level] - ORDER[z.level])
}

/** Recordatorios en vivo: se recalculan al cambiar los datos y al volver a abrir la app. */
export function useReminders() {
  const [tick, setTick] = useState(0)
  const features = useFeatures() // al cambiar lo que usas, se recalculan los pendientes
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && setTick((n) => n + 1)
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
  return useLiveQuery(() => computeReminders(), [tick, features]) ?? []
}
