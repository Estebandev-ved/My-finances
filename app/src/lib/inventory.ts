import { businessById } from './business'
import { db, type Product, type Supply } from './db'
import { addTx } from './transactions'

const round2 = (n: number) => Math.round(n * 100) / 100

/** Costo de hacer una unidad del producto, según el costo actual de cada insumo. */
export function productCost(product: Product, supplies: Supply[]) {
  return product.recipe.reduce((sum, line) => sum + line.qty * (supplies.find((s) => s.id === line.supplyId)?.unitCost ?? 0), 0)
}

/** Ganancia por unidad y margen % (null si el producto no tiene precio). */
export function productMargin(product: Product, supplies: Supply[]) {
  const cost = productCost(product, supplies)
  const profit = product.price - cost
  return { cost, profit, margin: product.price > 0 ? (profit / product.price) * 100 : null }
}

/**
 * Compraste insumos: se anota el gasto en la cuenta, sube el inventario
 * y el costo por unidad pasa a ser el promedio ponderado entre lo que tenías y lo nuevo.
 */
export function restock(supply: Supply, qty: number, totalCost: number, accountId: number) {
  return db.transaction('rw', [db.supplies, db.transactions, db.accounts, db.products, db.receipts, db.businesses], async () => {
    const fresh = await db.supplies.get(supply.id)
    if (!fresh) return
    const biz = await businessById(supply.business)
    const onHand = Math.max(0, fresh.stock)
    const unitCost = (onHand * fresh.unitCost + totalCost) / (onHand + qty)
    await db.supplies.update(fresh.id, { stock: round2(fresh.stock + qty), unitCost: round2(unitCost) })
    await addTx({
      type: 'expense',
      amount: totalCost,
      category: biz?.costCat ?? 'Insumos',
      accountId,
      note: `Compra: ${fresh.name} ×${qty}`,
      date: Date.now(),
      tags: ['insumos'],
    })
  })
}
