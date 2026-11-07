import { useSyncExternalStore } from 'react'

/**
 * Cada persona elige qué partes de Myfinance quiere ver. Todas las funciones existen siempre:
 * esto solo oculta lo que no le sirve (por ejemplo, quien no tiene negocio no ve ventas ni inventario).
 */
export type FeatureId = 'business' | 'loans' | 'investing' | 'goals' | 'budget' | 'recurring' | 'reports'

export const FEATURES: { id: FeatureId; title: string; hint: string }[] = [
  { id: 'recurring', title: 'Ingresos fijos', hint: 'Sueldo, mesada o pagos que se repiten, anotados solos' },
  { id: 'budget', title: 'Presupuesto', hint: 'Topes por categoría y cuánto repartir de lo que recibes' },
  { id: 'goals', title: 'Metas de ahorro', hint: 'Metas tuyas y en grupo con tus amigos' },
  { id: 'reports', title: 'Reportes', hint: 'Resumen del mes, gráficas y exportar a Excel o PDF' },
  { id: 'business', title: 'Tengo un negocio', hint: 'Ventas, costos, fiado e inventario' },
  { id: 'loans', title: 'Presto plata', hint: 'Préstamos con rendimiento y fechas de cobro' },
  { id: 'investing', title: 'Invierto o tengo cripto', hint: 'Binance, USDT en vivo, rendimientos y proyección' },
]

export type FeatureMap = Record<FeatureId, boolean>

const ALL = Object.fromEntries(FEATURES.map((f) => [f.id, true])) as FeatureMap
const NONE = Object.fromEntries(FEATURES.map((f) => [f.id, false])) as FeatureMap

/** Combinaciones listas para empezar rápido. */
export const PRESETS: { id: string; title: string; hint: string; on: FeatureMap }[] = [
  { id: 'work', title: 'Recibo plata del trabajo', hint: 'Sueldo, gastos, presupuesto y metas', on: { ...NONE, recurring: true, budget: true, goals: true, reports: true } },
  { id: 'allowance', title: 'Vivo de mi mesada', hint: 'Mesada, gastos y metas', on: { ...NONE, recurring: true, budget: true, goals: true } },
  { id: 'business', title: 'Tengo un negocio', hint: 'Todo lo anterior más ventas e inventario', on: { ...NONE, recurring: true, budget: true, goals: true, reports: true, business: true } },
  { id: 'all', title: 'Quiero todo', hint: 'Todas las funciones', on: ALL },
]

interface Stored {
  /** La persona ya eligió (o se le dejó todo activo por tener datos previos) */
  chosen: boolean
  on: FeatureMap
}

const KEY = 'myfinance:features'

function read(): Stored {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Stored>
      return { chosen: !!p.chosen, on: { ...ALL, ...(p.on ?? {}) } }
    }
  } catch {
    /* sin almacenamiento */
  }
  return { chosen: false, on: ALL }
}

let state = read()
const listeners = new Set<() => void>()

function write(next: Stored) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
}

export const readFeatures = () => state.on
export const featuresChosen = () => state.chosen
export const setFeatures = (on: FeatureMap) => write({ chosen: true, on })
export const toggleFeature = (id: FeatureId) => write({ chosen: true, on: { ...state.on, [id]: !state.on[id] } })

/** Para el respaldo en la nube: lo que la persona eligió viaja con sus datos. */
export const exportFeatures = (): Stored => state
export function importFeatures(s: unknown) {
  if (s && typeof s === 'object' && 'on' in s) {
    const p = s as Partial<Stored>
    write({ chosen: !!p.chosen, on: { ...ALL, ...(p.on ?? {}) } })
  }
}

/** Activo todo y marco que ya eligió (personas con datos previos que no deben perder nada). */
export const keepEverything = () => write({ chosen: true, on: ALL })

export function useFeatures() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => state,
  )
}
