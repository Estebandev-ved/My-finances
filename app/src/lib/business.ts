import { useLiveQuery } from 'dexie-react-hooks'
import { Cake, Camera, Car, Coffee, CupSoda, Hammer, Laptop, Music, Package, Palette, Scissors, Shirt, ShoppingBag, Sparkles, Store, Utensils, Wrench, type LucideIcon } from 'lucide-react'
import { db, type Business, type BusinessId, type Credit } from './db'
import { addTx } from './transactions'

/** Íconos para elegir al crear un negocio. */
export const BUSINESS_ICONS: { key: string; label: string; icon: LucideIcon }[] = [
  { key: 'store', label: 'Tienda', icon: Store },
  { key: 'cup', label: 'Bebidas', icon: CupSoda },
  { key: 'cake', label: 'Postres', icon: Cake },
  { key: 'food', label: 'Comida', icon: Utensils },
  { key: 'coffee', label: 'Café', icon: Coffee },
  { key: 'shirt', label: 'Ropa', icon: Shirt },
  { key: 'bag', label: 'Compras', icon: ShoppingBag },
  { key: 'scissors', label: 'Belleza', icon: Scissors },
  { key: 'wrench', label: 'Servicios', icon: Wrench },
  { key: 'hammer', label: 'Oficios', icon: Hammer },
  { key: 'laptop', label: 'Digital', icon: Laptop },
  { key: 'camera', label: 'Fotos', icon: Camera },
  { key: 'palette', label: 'Arte', icon: Palette },
  { key: 'music', label: 'Música', icon: Music },
  { key: 'car', label: 'Transporte', icon: Car },
  { key: 'package', label: 'Productos', icon: Package },
  { key: 'sparkles', label: 'Otro', icon: Sparkles },
]

export const iconFor = (key: string): LucideIcon => BUSINESS_ICONS.find((i) => i.key === key)?.icon ?? Store

/** Un negocio con los nombres derivados que usa el resto de la app. */
export interface BusinessView extends Business {
  label: string
  /** Categoría de las ventas de este negocio (su nombre) */
  saleCat: string
  /** Categoría de los gastos de insumos de este negocio */
  costCat: string
}

export const viewOf = (b: Business): BusinessView => ({ ...b, label: b.name, saleCat: b.name, costCat: `Insumos ${b.name.toLowerCase()}` })

/** Los negocios de la persona en vivo (undefined mientras cargan). */
export function useBusinesses(): BusinessView[] | undefined {
  return useLiveQuery(async () => (await db.businesses.toArray()).map(viewOf))
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 20) || 'negocio'

const cleanName = (n: string) => n.trim().replace(/\s+/g, ' ').slice(0, 24)

export async function createBusiness(rawName: string, icon: string): Promise<'ok' | 'vacio' | 'repetido'> {
  const name = cleanName(rawName)
  if (!name) return 'vacio'
  const all = await db.businesses.toArray()
  if (all.some((b) => b.name.toLowerCase() === name.toLowerCase())) return 'repetido'
  await db.businesses.add({ id: `${slug(name)}-${Math.random().toString(36).slice(2, 6)}`, name, icon })
  return 'ok'
}

/** Cambia nombre e ícono; las ventas y costos ya registrados pasan a la categoría con el nombre nuevo. */
export async function updateBusiness(b: Business, rawName: string, icon: string): Promise<'ok' | 'vacio' | 'repetido'> {
  const name = cleanName(rawName)
  if (!name) return 'vacio'
  const all = await db.businesses.toArray()
  if (all.some((x) => x.id !== b.id && x.name.toLowerCase() === name.toLowerCase())) return 'repetido'
  const before = viewOf(b)
  const after = viewOf({ ...b, name })
  await db.transaction('rw', [db.businesses, db.transactions], async () => {
    await db.businesses.update(b.id, { name, icon })
    if (before.saleCat !== after.saleCat) {
      await db.transactions.filter((t) => t.type === 'sale' && t.category === before.saleCat).modify({ category: after.saleCat })
      await db.transactions.filter((t) => t.type === 'expense' && t.category === before.costCat).modify({ category: after.costCat })
    }
  })
  return 'ok'
}

/** Borra el negocio con sus insumos, productos y fiados. Los movimientos ya anotados se quedan. */
export async function deleteBusiness(b: Business) {
  await db.transaction('rw', [db.businesses, db.supplies, db.products, db.credits], async () => {
    await db.supplies.where('business').equals(b.id).delete()
    await db.products.where('business').equals(b.id).delete()
    await db.credits.where('business').equals(b.id).delete()
    await db.businesses.delete(b.id)
  })
}

export const businessById = async (id: BusinessId) => {
  const b = await db.businesses.get(id)
  return b ? viewOf(b) : undefined
}

/** Anota un fiado nuevo y deja constancia en Movimientos (aún no toca ninguna cuenta). */
export function addCredit(c: { business: BusinessId; person: string; amount: number }) {
  const now = Date.now()
  return db.transaction('rw', db.credits, db.trail, async () => {
    await db.credits.add({ ...c, date: now })
    await db.trail.add({ date: now, kind: 'credit-new', person: c.person, amount: c.amount })
  })
}

/** Borra un fiado sin cobrarlo, dejando constancia. */
export function removeCredit(credit: Credit) {
  return db.transaction('rw', db.credits, db.trail, async () => {
    await db.credits.delete(credit.id)
    return db.trail.add({ date: Date.now(), kind: 'credit-removed', person: credit.person, amount: credit.amount })
  })
}

/** Deshace el borrado de un fiado: vuelve el fiado y se quita la constancia del borrado. */
export function restoreCredit(credit: Credit, trailId: number) {
  return db.transaction('rw', db.credits, db.trail, async () => {
    await db.credits.put(credit)
    await db.trail.delete(trailId)
  })
}

/** Lo que aún te deben de un fiado (descontando los abonos). */
export const creditLeft = (c: Pick<Credit, 'amount' | 'paid'>) => Math.max(0, c.amount - (c.paid ?? 0))

/**
 * Cobra un fiado (todo lo que falta, o un abono): entra como venta a la cuenta elegida.
 * Cuando el resto llega a cero, el fiado queda saldado.
 */
export function collectCredit(credit: Credit, accountId: number, amount = creditLeft(credit)) {
  return db.transaction('rw', [db.transactions, db.accounts, db.credits, db.businesses, db.supplies, db.products, db.receipts], async () => {
    const left = creditLeft(credit)
    const pay = Math.min(Math.max(0, Math.round(amount)), left)
    if (pay <= 0) return
    const biz = await businessById(credit.business)
    const rest = left - pay
    await addTx({
      type: 'sale',
      amount: pay,
      category: biz?.saleCat ?? 'Ventas',
      accountId,
      note: rest > 0 ? `Abono de fiado: ${credit.person} (faltan ${rest.toLocaleString('es-CO')})` : `Fiado cobrado: ${credit.person}`,
      date: Date.now(),
    })
    await db.credits.update(credit.id, rest > 0 ? { paid: (credit.paid ?? 0) + pay } : { paid: credit.amount, paidAt: Date.now() })
  })
}
