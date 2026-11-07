import type { Stats } from './cloud'
import { PROFESSIONS } from './avatar'
import { INCOME_KINDS } from './income'
import type { SurveySummary } from './survey'

const DAY = 86_400_000

/** Un grupo con menos personas que esto no se muestra ni se exporta: así nadie queda identificable. */
export const MIN_GROUP = 5

export interface AllyRow {
  s: Stats
  /** Última vez que abrió la app (ms) */
  seen: number | null
}

export interface Segment {
  label: string
  n: number
  avgRate: number | null
  avgScore: number | null
}

export interface AllyMetrics {
  n: number
  /** ¿Hay suficientes personas para sacar el reporte hacia afuera? */
  shareable: boolean
  active7: number | null
  active30: number | null
  avgRate: number | null
  medianRate: number | null
  pctSave10: number | null
  pctSave20: number | null
  pctNegative: number | null
  /** Cuánto cambió el % de ahorro entre el primer y el último mes registrado */
  improvedN: number
  avgDelta: number | null
  pctImproved: number | null
  avgActiveDays: number | null
  avgStreak: number | null
  /** De los últimos 14 días, cuántos completa la ruta diaria (promedio) */
  avgPathDays14: number | null
  /** % de personas que completó la ruta al menos 1 vez en los últimos 14 días */
  pctPath14: number | null
  avgLevel: number | null
  avgScore: number | null
  medianNet: number | null
  avgLiquid: number | null
  pctWithGoals: number | null
  segments: Segment[]
  /** Por cómo le entra la plata (sueldo, rebusque, negocio…) */
  incomeSegments: Segment[]
}

const avg = (l: number[]) => (l.length ? Math.round((l.reduce((s, v) => s + v, 0) / l.length) * 10) / 10 : null)
const pct = (num: number, den: number) => (den > 0 ? Math.round((num / den) * 100) : null)
const median = (l: number[]) => {
  if (!l.length) return null
  const s = [...l].sort((a, z) => a - z)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2)
}
const nums = (l: (number | undefined | null)[]) => l.filter((v): v is number => typeof v === 'number')

/** Resumen anónimo y agregado de las personas que aceptaron compartir cifras. Nunca incluye nombres ni movimientos. */
export function aggregate(rows: AllyRow[], now = Date.now()): AllyMetrics {
  const n = rows.length
  const rates = nums(rows.map((r) => r.s.savingsRate))
  const deltas = rows
    .map((r) => r.s.rateHistory)
    .filter((h): h is { m: string; rate: number }[] => Array.isArray(h) && h.length >= 2)
    .map((h) => h[h.length - 1].rate - h[0].rate)

  const byProf = new Map<string, AllyRow[]>()
  for (const r of rows) {
    const k = r.s.profession ?? 'casual'
    byProf.set(k, [...(byProf.get(k) ?? []), r])
  }
  const segments: Segment[] = [...byProf]
    .map(([id, list]) => ({
      label: PROFESSIONS.find((p) => p.id === id)?.label ?? 'Otro',
      n: list.length,
      avgRate: avg(nums(list.map((r) => r.s.savingsRate))),
      avgScore: avg(nums(list.map((r) => r.s.coachScore))),
    }))
    .sort((a, z) => z.n - a.n)

  const byIncome = new Map<string, AllyRow[]>()
  for (const r of rows) if (r.s.incomeKind) byIncome.set(r.s.incomeKind, [...(byIncome.get(r.s.incomeKind) ?? []), r])
  const incomeSegments: Segment[] = [...byIncome]
    .map(([id, list]) => ({
      label: INCOME_KINDS.find((k) => k.id === id)?.label ?? 'Otro',
      n: list.length,
      avgRate: avg(nums(list.map((r) => r.s.savingsRate))),
      avgScore: avg(nums(list.map((r) => r.s.coachScore))),
    }))
    .sort((a, z) => z.n - a.n)

  return {
    n,
    shareable: n >= MIN_GROUP,
    active7: pct(rows.filter((r) => r.seen !== null && now - r.seen <= 7 * DAY).length, n),
    active30: pct(rows.filter((r) => r.seen !== null && now - r.seen <= 30 * DAY).length, n),
    avgRate: avg(rates),
    medianRate: median(rates),
    pctSave10: pct(rates.filter((v) => v >= 10).length, rates.length),
    pctSave20: pct(rates.filter((v) => v >= 20).length, rates.length),
    pctNegative: pct(rates.filter((v) => v < 0).length, rates.length),
    improvedN: deltas.length,
    avgDelta: avg(deltas),
    pctImproved: pct(deltas.filter((d) => d > 0).length, deltas.length),
    avgActiveDays: avg(nums(rows.map((r) => r.s.activeDays30))),
    avgStreak: avg(nums(rows.map((r) => r.s.streak))),
    avgPathDays14: avg(nums(rows.map((r) => r.s.pathDays14))),
    pctPath14: (() => {
      const known = nums(rows.map((r) => r.s.pathDays14))
      return pct(known.filter((d) => d >= 1).length, known.length)
    })(),
    avgLevel: avg(nums(rows.map((r) => r.s.level))),
    avgScore: avg(nums(rows.map((r) => r.s.coachScore))),
    medianNet: median(rows.map((r) => r.s.net)),
    avgLiquid: avg(rows.map((r) => r.s.liquid)),
    pctWithGoals: pct(rows.filter((r) => r.s.goalsPct !== null).length, n),
    segments,
    incomeSegments,
  }
}

const show = (v: number | null, unit = '') => (v === null ? '' : `${v}${unit}`)

/** Líneas del reporte para entregar a un aliado (CSV con ; y BOM, que Excel en español abre bien). */
export function allyCsv(m: AllyMetrics, date = new Date(), survey?: SurveySummary): string {
  const rows: string[][] = [
    ['Reporte agregado y anónimo — Myfinance', date.toISOString().slice(0, 10)],
    ['Personas incluidas (aceptaron compartir cifras)', String(m.n)],
    [],
    ['Indicador', 'Valor'],
    ['Activos en los últimos 7 días (%)', show(m.active7)],
    ['Activos en los últimos 30 días (%)', show(m.active30)],
    ['Ahorro promedio del mes (%)', show(m.avgRate)],
    ['Ahorro mediano del mes (%)', show(m.medianRate)],
    ['Ahorran 10% o más (%)', show(m.pctSave10)],
    ['Ahorran 20% o más (%)', show(m.pctSave20)],
    ['Gastan más de lo que ganan (%)', show(m.pctNegative)],
    [`Mejora de ahorro (puntos, ${m.improvedN} personas con 2+ meses)`, show(m.avgDelta)],
    ['Mejoraron su ahorro (%)', show(m.pctImproved)],
    ['Días activos al mes (promedio)', show(m.avgActiveDays)],
    ['Racha de días anotando (promedio)', show(m.avgStreak)],
    ['Completan la ruta diaria al menos 1 vez en 14 días (%)', show(m.pctPath14)],
    ['Días de la ruta completados en 14 días (promedio)', show(m.avgPathDays14)],
    ['Nivel en la app (promedio)', show(m.avgLevel)],
    ['Salud financiera 0-100 (promedio)', show(m.avgScore)],
    ['Patrimonio mediano (COP)', show(m.medianNet)],
    ['Dinero disponible promedio (COP)', show(m.avgLiquid)],
    ['Tienen metas de ahorro (%)', show(m.pctWithGoals)],
    ...(survey && survey.n >= MIN_GROUP
      ? [
          [`Encuesta del piloto (${survey.n} respuestas): dicen que cambió cómo manejan su plata (%)`, show(survey.pctChanged)],
          ['Encuesta del piloto: utilidad de la app (1 a 5)', show(survey.avgUseful)],
        ]
      : []),
    [],
    ['Segmento por ocupación', 'Personas', 'Ahorro promedio (%)', 'Salud promedio'],
    ...m.segments.map((s) => (s.n >= MIN_GROUP ? [s.label, String(s.n), show(s.avgRate), show(s.avgScore)] : [s.label, `menos de ${MIN_GROUP}`, '', ''])),
    [],
    ['Segmento por cómo le entra la plata', 'Personas', 'Ahorro promedio (%)', 'Salud promedio'],
    ...m.incomeSegments.map((s) => (s.n >= MIN_GROUP ? [s.label, String(s.n), show(s.avgRate), show(s.avgScore)] : [s.label, `menos de ${MIN_GROUP}`, '', ''])),
  ]
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`
  return '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n')
}
