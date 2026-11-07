import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { fs } from './firebase'

export interface SurveyAnswer {
  /** 1 a 5: ¿cambió cómo manejas tu plata? */
  changed: number
  /** 1 a 5: ¿qué tan útil te ha sido? */
  useful: number
  wish: string
}

const DONE = 'myfinance:survey-done'
const LATER = 'myfinance:survey-later'
const REASK_AFTER = 7 * 86_400_000

const get = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

export const surveyDone = () => get(DONE) !== null
export const surveySnoozed = () => Date.now() - Number(get(LATER) ?? 0) < REASK_AFTER

export function snoozeSurvey() {
  try {
    localStorage.setItem(LATER, String(Date.now()))
  } catch {
    /* sin almacenamiento */
  }
}

/** Guarda la respuesta del piloto. Solo la ve el admin; sirve para saber si la app de verdad ayuda. */
export async function sendSurvey(uid: string, name: string, a: SurveyAnswer) {
  await setDoc(doc(fs, 'feedback', uid), { name, changed: a.changed, useful: a.useful, wish: a.wish.trim().slice(0, 500), createdAt: serverTimestamp() })
  try {
    localStorage.setItem(DONE, String(Date.now()))
  } catch {
    /* sin almacenamiento */
  }
}

export interface SurveyRow {
  uid: string
  name: string
  changed: number
  useful: number
  wish: string
}

export interface SurveySummary {
  n: number
  avgChanged: number | null
  /** % que dio 4 o 5 a "cambió cómo manejo mi plata" */
  pctChanged: number | null
  avgUseful: number | null
}

export function summarizeSurvey(rows: SurveyRow[]): SurveySummary {
  const n = rows.length
  const avg = (k: 'changed' | 'useful') => (n ? Math.round((rows.reduce((s, r) => s + r[k], 0) / n) * 10) / 10 : null)
  return { n, avgChanged: avg('changed'), pctChanged: n ? Math.round((rows.filter((r) => r.changed >= 4).length / n) * 100) : null, avgUseful: avg('useful') }
}
