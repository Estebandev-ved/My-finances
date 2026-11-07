import { Armchair, Bike, Gamepad2, Laptop, Package, Smartphone, Tv, WashingMachine, type LucideIcon } from 'lucide-react'
import type { Asset, AssetKind } from './db'

const YEAR = 365.25 * 86_400_000

/** Tipos de cosas, con cuánto suele conservar su valor de reventa por año y el mínimo que casi siempre se consigue. */
export const ASSET_KINDS: Record<AssetKind, { label: string; icon: LucideIcon; keepPerYear: number; floor: number }> = {
  phone: { label: 'Celular', icon: Smartphone, keepPerYear: 0.65, floor: 0.15 },
  computer: { label: 'Computador', icon: Laptop, keepPerYear: 0.72, floor: 0.15 },
  tv: { label: 'TV o pantalla', icon: Tv, keepPerYear: 0.75, floor: 0.15 },
  console: { label: 'Consola', icon: Gamepad2, keepPerYear: 0.82, floor: 0.2 },
  vehicle: { label: 'Moto o bici', icon: Bike, keepPerYear: 0.88, floor: 0.25 },
  appliance: { label: 'Electrodoméstico', icon: WashingMachine, keepPerYear: 0.8, floor: 0.15 },
  furniture: { label: 'Mueble', icon: Armchair, keepPerYear: 0.75, floor: 0.1 },
  other: { label: 'Otra cosa', icon: Package, keepPerYear: 0.8, floor: 0.1 },
}

export const ASSET_KIND_IDS = Object.keys(ASSET_KINDS) as AssetKind[]

/**
 * Cálculo aproximado de por cuánto se vendería hoy: precio de compra × lo que conserva por cada año de uso.
 * No es un precio de mercado; sirve de punto de partida para que la persona lo ajuste.
 */
export function estimateSale(a: Pick<Asset, 'kind' | 'boughtPrice' | 'boughtAt'>, now = Date.now()): number | null {
  if (!a.boughtPrice || a.boughtPrice <= 0) return null
  const k = ASSET_KINDS[a.kind]
  const years = a.boughtAt ? Math.max(0, (now - a.boughtAt) / YEAR) : 1
  const kept = Math.max(k.floor, Math.pow(k.keepPerYear, years))
  return Math.round((a.boughtPrice * kept) / 1000) * 1000
}

/** Lo que se cuenta como valor: lo que la persona puso o, si no, el cálculo aproximado. */
export const assetValue = (a: Asset, now = Date.now()) => a.sellValue ?? estimateSale(a, now) ?? 0

export const totalAssets = (list: Asset[], now = Date.now()) => list.reduce((s, a) => s + assetValue(a, now), 0)
