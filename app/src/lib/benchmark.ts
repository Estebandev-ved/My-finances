import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { PROFESSIONS } from './avatar'
import { fs } from './firebase'
import { aggregate, MIN_GROUP, type AllyRow } from './metrics'

/** Cifras del grupo, anónimas y juntas, que el admin publica para que todos se comparen. */
export interface Benchmark {
  n: number
  avgRate: number | null
  medianRate: number | null
  pctSave10: number | null
  avgScore: number | null
  avgActiveDays: number | null
  /** Solo grupos con suficiente gente */
  segments: { id: string; label: string; n: number; avgRate: number | null }[]
  updatedAt: number
}

export const benchmarkRef = () => doc(fs, 'benchmarks', 'group')

/** Arma lo que se publica (null si el grupo es muy pequeño para que nadie sea reconocible). */
export function buildBenchmark(rows: AllyRow[]): Omit<Benchmark, 'updatedAt'> | null {
  const m = aggregate(rows)
  if (m.n < MIN_GROUP) return null
  const idOf = (label: string) => PROFESSIONS.find((p) => p.label === label)?.id ?? 'casual'
  return {
    n: m.n,
    avgRate: m.avgRate,
    medianRate: m.medianRate,
    pctSave10: m.pctSave10,
    avgScore: m.avgScore,
    avgActiveDays: m.avgActiveDays,
    segments: m.segments.filter((s) => s.n >= MIN_GROUP).map((s) => ({ id: idOf(s.label), label: s.label, n: s.n, avgRate: s.avgRate })),
  }
}

/** El comparativo del grupo en vivo. null = todavía no hay (grupo pequeño o sin publicar). */
export function useBenchmark(): Benchmark | null | undefined {
  const [b, setB] = useState<Benchmark | null | undefined>(undefined)
  useEffect(
    () =>
      onSnapshot(
        benchmarkRef(),
        (s) => setB(s.exists() ? (s.data() as Benchmark) : null),
        () => setB(null),
      ),
    [],
  )
  return b
}
