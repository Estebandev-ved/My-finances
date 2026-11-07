import { httpsCallable } from 'firebase/functions'
import { readAvatar } from './avatar'
import type { CoachReport } from './coach'
import { db } from './db'
import { fns } from './firebase'
import { streaks } from './game'

const CONSENT_KEY = 'myfinance:ai-consent'

/** La persona aceptó (en este dispositivo) enviar un resumen del mes a la IA. */
export function hasAiConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) !== null
  } catch {
    return false
  }
}

export function setAiConsent(on: boolean) {
  try {
    if (on) localStorage.setItem(CONSENT_KEY, String(Date.now()))
    else localStorage.removeItem(CONSENT_KEY)
  } catch {
    /* sin almacenamiento */
  }
}

/**
 * Lo único que sale del teléfono: totales del mes, categorías con su monto, y porcentajes.
 * Nunca movimientos sueltos, notas, lugares, fotos, nombres de metas ni de personas.
 */
async function buildSummary(report: CoachReport) {
  const [goals, debts, txs] = await Promise.all([db.goals.toArray(), db.debts.toArray(), db.transactions.toArray()])
  const target = goals.reduce((s, g) => s + g.target, 0)
  const saved = goals.reduce((s, g) => s + Math.min(g.saved, g.target), 0)
  const installments = debts.reduce((s, d) => s + (d.installment ?? 0), 0)
  return {
    profession: readAvatar().cfg.profession,
    income: report.income,
    expense: report.expense,
    savingsRate: report.savingsRate,
    projectedBalance: report.balanceProjected,
    daysLeft: report.daysLeft,
    perDay: report.perDay,
    score: report.score,
    streak: streaks(txs, Date.now()).current,
    goalsPct: target > 0 ? Math.round((saved / target) * 100) : null,
    debtInstallmentsPct: report.income > 0 && installments > 0 ? Math.round((installments / report.income) * 100) : null,
    categories: report.topCategories.map((c) => ({ name: c.name, amount: c.amount, prev: c.prev })),
    notes: report.insights.map((i) => i.title),
  }
}

export class AiUnavailableError extends Error {}

/** Pide consejos personalizados a la IA. Lanza un Error con un mensaje claro para mostrar tal cual. */
export async function askAiCoach(report: CoachReport): Promise<string> {
  const summary = await buildSummary(report)
  try {
    const res = await httpsCallable<{ summary: typeof summary }, { text: string }>(fns, 'aiCoach')({ summary })
    return res.data.text
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    const message = (e as { message?: string }).message ?? ''
    if (code === 'functions/resource-exhausted' || code === 'functions/permission-denied' || code === 'functions/unauthenticated') throw new Error(message)
    // Sin función desplegada (aún no activada) o sin conexión
    if (!navigator.onLine) throw new Error('Sin internet. Intenta cuando tengas conexión.')
    throw new AiUnavailableError('El Coach con IA todavía no está activado. Mientras tanto, usa los consejos de arriba.')
  }
}
