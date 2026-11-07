import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Category } from './db'

export type CatType = Category['type']

/** Categorías de partida. Cada persona puede cambiarlas en Más → Categorías. */
export const DEFAULT_CATEGORIES: Record<CatType, string[]> = {
  income: ['Mesada', 'Sueldo', 'Rendimiento', 'Otro'],
  expense: ['Comida', 'Transporte', 'U', 'Ocio', 'Salud', 'Servicios', 'Otro'],
}

/** Categorías de la persona; mientras no haya editado ninguna, se usan las de partida. */
export function useCategories(type: CatType): string[] {
  const rows = useLiveQuery(() => db.categories.toArray())
  if (!rows) return DEFAULT_CATEGORIES[type]
  if (rows.length === 0) return DEFAULT_CATEGORIES[type]
  return rows.filter((c) => c.type === type).sort((a, z) => a.id - z.id).map((c) => c.name)
}

/** Antes de editar por primera vez, pasamos las de partida a la base de datos. */
export async function ensureCategories() {
  if ((await db.categories.count()) > 0) return
  await db.categories.bulkAdd([...DEFAULT_CATEGORIES.income.map((name) => ({ type: 'income' as const, name })), ...DEFAULT_CATEGORIES.expense.map((name) => ({ type: 'expense' as const, name }))] as Category[])
}

/** Reemplaza todas las categorías por las elegidas (se usa al empezar). */
export async function setCategories(income: string[], expense: string[]) {
  await db.transaction('rw', db.categories, async () => {
    await db.categories.clear()
    await db.categories.bulkAdd([...income.map((name) => ({ type: 'income' as const, name })), ...expense.map((name) => ({ type: 'expense' as const, name }))] as Category[])
  })
}

const clean = (n: string) => n.trim().replace(/\s+/g, ' ').slice(0, 24)

export async function addCategory(type: CatType, rawName: string): Promise<'ok' | 'vacio' | 'repetida'> {
  const name = clean(rawName)
  if (!name) return 'vacio'
  await ensureCategories()
  const rows = await db.categories.where('type').equals(type).toArray()
  if (rows.some((c) => c.name.toLowerCase() === name.toLowerCase())) return 'repetida'
  await db.categories.add({ type, name } as Category)
  return 'ok'
}

/** Renombra la categoría y también en lo ya registrado (movimientos, topes y recurrentes). */
export async function renameCategory(c: Category, rawName: string): Promise<'ok' | 'vacio' | 'repetida'> {
  const name = clean(rawName)
  if (!name) return 'vacio'
  const rows = await db.categories.where('type').equals(c.type).toArray()
  if (rows.some((r) => r.id !== c.id && r.name.toLowerCase() === name.toLowerCase())) return 'repetida'
  await db.transaction('rw', [db.categories, db.transactions, db.budgets, db.recurring, db.pockets], async () => {
    await db.categories.update(c.id, { name })
    await db.transactions.filter((t) => t.category === c.name).modify({ category: name })
    await db.recurring.filter((r) => r.category === c.name).modify({ category: name })
    await db.pockets.filter((p) => (p.categories ?? []).includes(c.name)).modify((p) => {
      p.categories = (p.categories ?? []).map((x) => (x === c.name ? name : x))
    })
    const budget = await db.budgets.get(c.name)
    if (budget) {
      await db.budgets.delete(c.name)
      await db.budgets.put({ category: name, limit: budget.limit })
    }
  })
  return 'ok'
}

/** Borra la categoría. Lo ya registrado conserva su nombre: no se pierde nada. */
export async function deleteCategory(c: Category) {
  await db.categories.delete(c.id)
}
