import { db, type Account, type Tx } from './db'
import { recordTxAdded, recordTxDeleted, recordTxEdited } from './ledger'

export type TxInput = Omit<Tx, 'id'>

const round6 = (n: number) => Math.round(n * 1e6) / 1e6

/** Cuánto cambia el saldo de la cuenta (en su moneda) por este movimiento. */
const effect = (t: Pick<Tx, 'type' | 'amount'>, a: Account) => (t.type === 'expense' ? -t.amount : t.amount) / a.rateToCop

async function shiftBalance(accountId: number, delta: number) {
  const acc = await db.accounts.get(accountId)
  if (!acc) return
  await db.accounts.update(accountId, { balance: round6(acc.balance + delta) })
}

async function applyEffect(t: Pick<Tx, 'type' | 'amount' | 'accountId' | 'cardId'>, sign: 1 | -1) {
  // Con tarjeta de crédito no se mueve ninguna cuenta: sube (o baja, al deshacer) lo que se debe en la tarjeta
  if (t.cardId != null) {
    const card = await db.debts.get(t.cardId)
    if (card) await db.debts.update(card.id, { owed: Math.max(0, card.owed + sign * (t.type === 'expense' ? t.amount : -t.amount)) })
    return
  }
  const acc = await db.accounts.get(t.accountId)
  if (acc) await shiftBalance(acc.id, sign * effect(t, acc))
}

/** Vender gasta insumos del inventario según la receta (sign = 1); borrar la venta los devuelve (sign = -1). */
async function applyItems(items: Tx['items'], sign: 1 | -1) {
  if (!items?.length) return
  for (const item of items) {
    const product = await db.products.get(item.productId)
    if (!product) continue
    for (const line of product.recipe) {
      const supply = await db.supplies.get(line.supplyId)
      if (supply) await db.supplies.update(supply.id, { stock: round6(supply.stock - sign * line.qty * item.qty) })
    }
  }
}

// Las deudas solo entran a la transacción cuando hay tarjeta de crédito de por medio (otras transacciones no las incluyen)
const tables = (...txs: Pick<Tx, 'cardId'>[]) => [db.transactions, db.accounts, db.supplies, db.products, db.receipts, ...(txs.some((t) => t.cardId != null) ? [db.debts] : [])]

/** Guarda el movimiento y ajusta el saldo y el inventario, todo o nada. Devuelve el id nuevo. */
export async function addTx(input: TxInput): Promise<number> {
  const id = await db.transaction('rw', tables(input), async () => {
    const id = await db.transactions.add(input)
    await applyEffect(input, 1)
    await applyItems(input.items, 1)
    return id
  })
  // Historial verificable: se anota aparte y sin esperar; si falla, no afecta el movimiento
  void recordTxAdded({ ...input, id })
  return id
}

/** Borra el movimiento (y su foto) y devuelve saldo e inventario a como estaban. */
export async function deleteTx(tx: Tx) {
  await db.transaction('rw', tables(tx), async () => {
    await applyEffect(tx, -1)
    await applyItems(tx.items, -1)
    await db.receipts.delete(tx.id)
    await db.transactions.delete(tx.id)
  })
  void recordTxDeleted(tx) // enmienda de borrado: el libro no se reescribe
}

/** Vuelve a poner un movimiento borrado (con su mismo id). La foto del recibo no se recupera. */
export async function restoreTx(tx: Tx) {
  const back: Tx = { ...tx, hasPhoto: undefined }
  await db.transaction('rw', tables(back), async () => {
    await db.transactions.add(back)
    await applyEffect(back, 1)
    await applyItems(back.items, 1)
  })
  void recordTxAdded(back)
}

/** Deshace el efecto anterior (en su cuenta) y aplica el nuevo (puede ser otra cuenta). */
export async function updateTx(old: Tx, next: TxInput) {
  await db.transaction('rw', tables(old, next), async () => {
    await applyEffect(old, -1)
    await applyItems(old.items, -1)
    await applyEffect(next, 1)
    await applyItems(next.items, 1)
    await db.transactions.put({ ...next, id: old.id })
  })
  void recordTxEdited(old, { ...next, id: old.id }) // enmienda: apunta a la versión anterior
}
