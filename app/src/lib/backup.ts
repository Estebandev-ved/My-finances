import { db } from './db'
import { exportAvatar, importAvatar } from './avatar'
import { exportFeatures, importFeatures } from './features'
import { exportGame, importGame } from './game'
import { exportIncome, importIncome } from './income'

const TABLES = () => [db.accounts, db.transactions, db.loans, db.credits, db.goals, db.budgets, db.recurring, db.supplies, db.products, db.receipts, db.businesses, db.categories, db.pockets, db.transfers, db.trail, db.wishes, db.assets, db.debts, db.snapshots]
const KEYS = ['accounts', 'transactions', 'loans', 'credits', 'goals', 'budgets']

export type Payload = Record<string, unknown> & { app: 'myfinance'; version: number }

/** Todos los datos de la app en un solo objeto (para el archivo de respaldo y para la nube). */
export async function buildPayload(): Promise<Payload> {
  return {
    app: 'myfinance',
    version: 1,
    exportedAt: new Date().toISOString(),
    accounts: await db.accounts.toArray(),
    transactions: await db.transactions.toArray(),
    loans: await db.loans.toArray(),
    credits: await db.credits.toArray(),
    goals: await db.goals.toArray(),
    budgets: await db.budgets.toArray(),
    recurring: await db.recurring.toArray(),
    supplies: await db.supplies.toArray(),
    products: await db.products.toArray(),
    businesses: await db.businesses.toArray(),
    categories: await db.categories.toArray(),
    pockets: await db.pockets.toArray(),
    transfers: await db.transfers.toArray(),
    trail: await db.trail.toArray(),
    wishes: await db.wishes.toArray(),
    assets: await db.assets.toArray(),
    debts: await db.debts.toArray(),
    snapshots: await db.snapshots.toArray(),
    prefs: exportFeatures(),
    avatar: exportAvatar(),
    game: exportGame(),
    income: exportIncome(),
  }
}

/** Reemplaza TODO lo que hay por el contenido de un respaldo. Lanza un Error legible si no sirve. */
export async function restorePayload(data: Record<string, unknown>) {
  if (data.app !== 'myfinance' || KEYS.some((k) => !Array.isArray(data[k]))) {
    throw new Error('Ese archivo no parece un respaldo de Myfinance.')
  }
  await db.transaction('rw', TABLES(), async () => {
    await Promise.all(TABLES().map((t) => t.clear()))
    await db.accounts.bulkPut(data.accounts as never[])
    await db.transactions.bulkPut(data.transactions as never[])
    await db.loans.bulkPut(data.loans as never[])
    await db.credits.bulkPut(data.credits as never[])
    await db.goals.bulkPut(data.goals as never[])
    await db.budgets.bulkPut(data.budgets as never[])
    // Tablas nuevas: un respaldo viejo puede no traerlas
    await db.recurring.bulkPut((data.recurring ?? []) as never[])
    await db.supplies.bulkPut((data.supplies ?? []) as never[])
    await db.products.bulkPut((data.products ?? []) as never[])
    await db.businesses.bulkPut((data.businesses ?? []) as never[])
    await db.categories.bulkPut((data.categories ?? []) as never[])
    // Un respaldo viejo trae topes por categoría: los pasamos a bolsillos
    const pockets = Array.isArray(data.pockets)
      ? data.pockets
      : (data.budgets as { category: string; limit: number }[]).map((b, i) => ({ name: b.category, kind: 'spend', limit: b.limit, categories: [b.category], createdAt: Date.now() + i }))
    await db.pockets.bulkPut(pockets as never[])
    await db.transfers.bulkPut((data.transfers ?? []) as never[])
    await db.trail.bulkPut((data.trail ?? []) as never[])
    await db.wishes.bulkPut((data.wishes ?? []) as never[])
    await db.assets.bulkPut((data.assets ?? []) as never[])
    await db.debts.bulkPut((data.debts ?? []) as never[])
    await db.snapshots.bulkPut((data.snapshots ?? []) as never[])
  })
  importFeatures(data.prefs)
  importAvatar(data.avatar)
  importGame(data.game)
  importIncome(data.income)
}

/** Descarga todos los datos como un archivo JSON. */
export async function exportData() {
  const blob = new Blob([JSON.stringify(await buildPayload(), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `myfinance-respaldo-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function importData(file: File) {
  let data: Record<string, unknown>
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('El archivo no es un respaldo válido.')
  }
  await restorePayload(data)
}

/** Borra todo y deja solo tus tres cuentas en cero, para empezar con datos reales. */
export async function resetData() {
  await db.transaction('rw', TABLES(), async () => {
    await Promise.all(TABLES().map((t) => t.clear()))
    await db.accounts.bulkAdd(EMPTY_ACCOUNTS as never[])
  })
}

export const EMPTY_ACCOUNTS = [{ name: 'Efectivo', kind: 'cash', currency: 'COP', balance: 0, rateToCop: 1 }]
