import Dexie, { type EntityTable } from 'dexie'
import type { LedgerEntry } from './ledgerCore'

export interface Account {
  id: number
  name: string
  /** bank = banco, wallet = billetera virtual, crypto = cripto, cash = efectivo ('nu' y 'binance' son de versiones anteriores) */
  kind: 'bank' | 'wallet' | 'crypto' | 'cash' | 'nu' | 'binance'
  currency: 'COP' | 'USDT'
  /** Saldo en la moneda propia de la cuenta */
  balance: number
  /** Cuánto vale 1 unidad de la cuenta en COP (1 para COP) */
  rateToCop: number
  /** Tasa de rendimiento anual efectiva, en % (opcional: solo si la cuenta rinde) */
  yieldEA?: number
  /** De quién es la plata de esta cuenta. Sin dato (cuentas de antes) = personal. */
  owner?: 'personal' | 'business'
}

/**
 * Rastro de plata prestada y fiados: lo que se presta, se devuelve, se fía o se borra. No es ingreso ni gasto
 * (no entra en los totales); solo deja constancia y aparece en Movimientos.
 */
export type TrailKind = 'loan-out' | 'loan-payment' | 'loan-back' | 'loan-removed' | 'credit-new' | 'credit-removed' | 'adjust-up' | 'adjust-down' | 'debt-payment'

export interface Trail {
  id: number
  date: number
  kind: TrailKind
  person: string
  /** Valor en COP */
  amount: number
  /** Cuenta de donde salió o a donde volvió la plata (si la hubo) */
  accountId?: number
  note?: string
}

/** Antojo en el Enfriador: se congela unas horas antes de decidir. No es gasto ni ingreso. */
export interface Wish {
  id: number
  name: string
  /** Precio en COP */
  price: number
  createdAt: number
  /** Cuándo se puede decidir (createdAt + 48 o 72 h) */
  due: number
  hours: 48 | 72
  /** Cómo se sentía al anotarlo (clave de FEELINGS en cooler.ts) */
  feeling?: string
  /** waiting = esperando o por decidir; dropped = lo dejó pasar; kept = lo sigue queriendo */
  status: 'waiting' | 'dropped' | 'kept'
  resolvedAt?: number
  /** Meta a la que se apartó el valor al dejarlo pasar */
  movedToGoal?: number
}

/** Plata movida de una cuenta a otra. No es ingreso ni gasto: solo cambia dónde está. */
export interface Transfer {
  id: number
  date: number
  fromId: number
  toId: number
  /** Valor en COP */
  amount: number
  note?: string
}

export interface Tx {
  id: number
  type: 'income' | 'expense' | 'sale'
  /** Monto en COP, siempre positivo */
  amount: number
  category: string
  accountId: number
  note?: string
  date: number
  /** Etiquetas libres, sin el #: ["uni", "salida"] */
  tags?: string[]
  /** Dónde se hizo el movimiento (si la persona lo permitió) */
  place?: { lat: number; lng: number; acc?: number; name?: string }
  /** Gasto pagado con tarjeta de crédito: id de la deuda (tipo tarjeta). Suma a lo que debes y no baja ninguna cuenta; `accountId` queda en 0. */
  cardId?: number
  /** Hay una foto del recibo guardada en este teléfono */
  hasPhoto?: boolean
  /** La persona dijo que fue un gasto de una sola vez: no entra en la proyección ni en los avisos de "te pasaste" */
  oneOff?: boolean
  /** Cómo se sentía la persona al gastar (clave de FEELINGS en cooler.ts). Opcional y solo en gastos. */
  mood?: string
  /** Productos vendidos (para descontar inventario) */
  items?: { productId: number; qty: number }[]
}

export interface Loan {
  id: number
  person: string
  concept: string
  amount: number
  /** Interés mensual como fracción (0.05 = 5 %) */
  monthlyRate: number
  nextDue: number
  startedAt?: number
  /** Desde cuándo corre el interés que aún no has cobrado */
  interestFrom?: number
}

/** Id de un negocio. Los de versiones anteriores son 'granizados' y 'brownies'. */
export type BusinessId = string

/** Un negocio propio de la persona. Sus ventas van a la categoría con su nombre, y sus insumos a "Insumos <nombre>". */
export interface Business {
  id: BusinessId
  name: string
  /** Clave del ícono (ver BUSINESS_ICONS) */
  icon: string
  /** Solo los negocios originales (granizados y brownies) usan sus personajes */
  character?: 'granizo' | 'brownie'
}

/** Categoría de ingresos o gastos que la persona crea y nombra. */
export interface Category {
  id: number
  type: 'income' | 'expense'
  name: string
}

/** Venta fiada: plata que te deben. No toca ninguna cuenta hasta que se cobra. */
export interface Credit {
  id: number
  business: BusinessId
  person: string
  amount: number
  date: number
  /** Cuánto te han abonado hasta ahora (el resto sigue pendiente) */
  paid?: number
  paidAt?: number
}

/** Meta de ahorro: el abono es una reserva mental, no mueve plata entre cuentas. */
export interface Goal {
  id: number
  name: string
  target: number
  saved: number
  deadline?: number
  createdAt: number
  /** De qué trata la meta (tecnología, gusto, inversión…): el asistente da consejos según esto */
  topic?: string
  /** Enlace de la compra: al cumplir la meta la app te recuerda y te lleva ahí */
  link?: string
  /** Cuándo marcaste que ya la compraste (deja de recordarse) */
  purchasedAt?: number
}

/**
 * Bolsillo: una bolsa con nombre.
 *  - spend: para gastar. Tiene un tope mensual y agrupa las categorías de gasto que cubre.
 *  - save: para ahorrar. Guarda lo que la persona va apartando, con una meta opcional.
 */
export interface Pocket {
  id: number
  name: string
  kind: 'spend' | 'save'
  /** Tope del periodo (solo spend) */
  limit?: number
  /** Cada cuánto se reinicia el tope: 'month' (por defecto) o 'half' = quincena (1–15 y 16–fin) */
  period?: 'month' | 'half'
  /** Categorías de gasto que cubre (solo spend) */
  categories?: string[]
  /** Lo apartado hasta hoy (solo save) */
  saved?: number
  /** Meta del bolsillo de ahorro (opcional) */
  target?: number
  /** Cuenta donde está físicamente la plata apartada (solo save). Sin dato = aún sin asignar. */
  accountId?: number
  color?: string
  createdAt: number
}

/** Tope mensual de gasto por categoría (versiones anteriores: ahora son bolsillos). */
export interface Budget {
  category: string
  limit: number
}

/** Ingreso o gasto que se anota solo cada cierto tiempo (la mesada, por ejemplo). */
export interface Recurring {
  id: number
  name: string
  type: 'income' | 'expense'
  amount: number
  category: string
  accountId: number
  freq: 'weekly' | 'biweekly' | 'monthly'
  /** Próxima fecha en que toca anotarlo */
  nextRun: number
  active: boolean
}

/** Insumo de un negocio (hielo, chocolate, vasos...). */
export interface Supply {
  id: number
  business: BusinessId
  name: string
  unit: string
  stock: number
  minStock: number
  /** Costo por unidad, en COP */
  unitCost: number
}

/** Producto que vendes y de qué insumos está hecho. */
export interface Product {
  id: number
  business: BusinessId
  name: string
  price: number
  recipe: { supplyId: number; qty: number }[]
}

/** Foto del recibo. Vive solo en este teléfono (no va al respaldo en la nube). */
export interface Receipt {
  txId: number
  blob: Blob
}

export type AssetKind = 'phone' | 'computer' | 'tv' | 'console' | 'vehicle' | 'appliance' | 'furniture' | 'other'

/** Algo que tienes y vale plata (celular, computador...): patrimonio que no está en una cuenta. */
export interface Asset {
  id: number
  name: string
  kind: AssetKind
  /** Cuánto costó, en COP (opcional) */
  boughtPrice?: number
  boughtAt?: number
  /** Por cuánto lo venderías hoy. Sin dato = se usa un cálculo aproximado a partir del precio y la edad. */
  sellValue?: number
  /** Cuándo se actualizó por última vez el valor de venta */
  valueAt?: number
  note?: string
  createdAt: number
}

/** Plata que debes: tarjeta de crédito, préstamo, plata que le debes a alguien. Resta del patrimonio. */
export interface Debt {
  id: number
  name: string
  kind: 'card' | 'loan' | 'other'
  /** Lo que debes hoy, en COP */
  owed: number
  /** Lo que ya has pagado de esta deuda, en COP (para el cerdito de deudas) */
  paid?: number
  /** Cupo total (solo tarjetas, opcional) */
  limit?: number
  /** Día del mes en que toca pagar (1–31) */
  dueDay?: number
  /** Valor de la cuota mensual, en COP */
  installment?: number
  /** Cuántas cuotas faltan (préstamos a plazo fijo) */
  installmentsLeft?: number
  /** Interés mensual, en % (opcional, mejora el cálculo de cuándo terminas) */
  monthlyRate?: number
  note?: string
  createdAt: number
}

/** Foto del patrimonio de un día, para ver cómo evoluciona. `day` es AAAA-MM-DD. */
export interface Snapshot {
  day: string
  /** Patrimonio neto: plata + cosas − deudas */
  net: number
  cash: number
  things: number
  debts: number
  at: number
}

const DAY = 86_400_000

/** Datos de ejemplo del módulo de negocios (costos, ventas extra y fiados). */
const demoBusiness = (now: number) => ({
  transactions: [
    { type: 'expense', amount: 28_000, category: 'Insumos granizados', accountId: 3, note: 'Hielo, jarabe y vasos', date: now - 4 * DAY },
    { type: 'expense', amount: 22_000, category: 'Insumos brownies', accountId: 3, note: 'Chocolate y harina', date: now - 6 * DAY },
    { type: 'sale', amount: 38_000, category: 'Brownies', accountId: 3, note: 'Venta brownies', date: now - 2 * DAY },
    { type: 'sale', amount: 30_000, category: 'Granizados', accountId: 3, note: 'Venta granizados', date: now - 5 * DAY },
  ] satisfies Omit<Tx, 'id'>[],
  credits: [
    { business: 'granizados', person: 'Camila', amount: 12_000, date: now - 2 * DAY },
    { business: 'brownies', person: 'Andrés', amount: 15_000, date: now - 4 * DAY },
  ] satisfies Omit<Credit, 'id'>[],
})

const demoGoals = (now: number) =>
  [
    { name: 'Portátil nuevo', target: 3_000_000, saved: 1_860_000, deadline: now + 140 * DAY, createdAt: now - 60 * DAY },
    { name: 'Viaje a Santa Marta', target: 1_500_000, saved: 420_000, deadline: now + 240 * DAY, createdAt: now - 30 * DAY },
  ] satisfies Omit<Goal, 'id'>[]

const DEMO_BUDGETS: Budget[] = [
  { category: 'Comida', limit: 150_000 },
  { category: 'Transporte', limit: 120_000 },
  { category: 'U', limit: 200_000 },
]

class FinanceDB extends Dexie {
  accounts!: EntityTable<Account, 'id'>
  transactions!: EntityTable<Tx, 'id'>
  loans!: EntityTable<Loan, 'id'>
  credits!: EntityTable<Credit, 'id'>
  goals!: EntityTable<Goal, 'id'>
  budgets!: EntityTable<Budget, 'category'>
  recurring!: EntityTable<Recurring, 'id'>
  supplies!: EntityTable<Supply, 'id'>
  products!: EntityTable<Product, 'id'>
  businesses!: EntityTable<Business, 'id'>
  categories!: EntityTable<Category, 'id'>
  pockets!: EntityTable<Pocket, 'id'>
  receipts!: EntityTable<Receipt, 'txId'>
  transfers!: EntityTable<Transfer, 'id'>
  trail!: EntityTable<Trail, 'id'>
  wishes!: EntityTable<Wish, 'id'>
  assets!: EntityTable<Asset, 'id'>
  debts!: EntityTable<Debt, 'id'>
  snapshots!: EntityTable<Snapshot, 'day'>
  /** Libro de solo-añadir del historial verificable (solo huellas, ver ledger.ts). Vive solo en este dispositivo. */
  ledger!: EntityTable<LedgerEntry, 'seq'>

  constructor() {
    super('myfinance')
    this.version(1).stores({
      accounts: '++id, kind',
      transactions: '++id, date, type, accountId',
      loans: '++id, nextDue',
    })

    // v2: ventas fiadas. Quien ya tenía la app recibe los datos de ejemplo del módulo de negocios.
    this.version(2)
      .stores({ credits: '++id, business' })
      .upgrade(async (tx) => {
        const demo = demoBusiness(Date.now())
        await tx.table('transactions').bulkAdd(demo.transactions)
        await tx.table('credits').bulkAdd(demo.credits)
      })

    // v3: los préstamos guardan desde cuándo corre el interés (los de ejemplo, ~un mes atrás)
    this.version(3)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('loans')
          .toCollection()
          .modify((l: Loan) => {
            l.startedAt ??= Date.now() - 30 * DAY
            l.interestFrom ??= l.startedAt
          }),
      )

    // v4: metas de ahorro y presupuesto mensual
    this.version(4)
      .stores({ goals: '++id', budgets: 'category' })
      .upgrade(async (tx) => {
        const now = Date.now()
        await tx.table('goals').bulkAdd(demoGoals(now))
        await tx.table('budgets').bulkAdd(DEMO_BUDGETS)
      })

    // v5: movimientos recurrentes, inventario, productos y fotos de recibos
    this.version(5).stores({
      recurring: '++id, nextRun',
      supplies: '++id, business',
      products: '++id, business',
      receipts: 'txId',
    })

    // v6: negocios y categorías propios. Quien ya usaba granizados o brownies los conserva como negocios.
    this.version(6)
      .stores({ businesses: 'id', categories: '++id, type' })
      .upgrade(async (tx) => {
        const txs = await tx.table('transactions').toArray()
        const uses = async (id: string, cat: string, cost: string) =>
          txs.some((t) => t.category === cat || t.category === cost) ||
          (await tx.table('supplies').where('business').equals(id).count()) > 0 ||
          (await tx.table('products').where('business').equals(id).count()) > 0 ||
          (await tx.table('credits').where('business').equals(id).count()) > 0
        if (await uses('granizados', 'Granizados', 'Insumos granizados')) await tx.table('businesses').put({ id: 'granizados', name: 'Granizados', icon: 'cup', character: 'granizo' })
        if (await uses('brownies', 'Brownies', 'Insumos brownies')) await tx.table('businesses').put({ id: 'brownies', name: 'Brownies', icon: 'cake', character: 'brownie' })
      })

    // v7: bolsillos. Los topes por categoría que ya tenías pasan a ser bolsillos de gasto.
    this.version(7)
      .stores({ pockets: '++id' })
      .upgrade(async (tx) => {
        const budgets = await tx.table('budgets').toArray()
        if (budgets.length === 0) return
        await tx.table('pockets').bulkAdd(budgets.map((b: Budget, i: number) => ({ name: b.category, kind: 'spend', limit: b.limit, categories: [b.category], createdAt: Date.now() + i })))
      })

    // v8: traslados entre cuentas. Los campos nuevos de cuentas y bolsillos (owner, accountId) son opcionales: no se pierde ni se cambia nada.
    this.version(8).stores({ transfers: '++id, date' })

    // v9: patrimonio en cosas (celular, computador...). Tabla nueva: no cambia nada de lo existente.
    this.version(9).stores({ assets: '++id, kind' })

    // v10: deudas e historial del patrimonio. Tablas nuevas: no cambia nada de lo existente.
    this.version(10).stores({ debts: '++id', snapshots: 'day' })

    // v11: libro del historial verificable. Tabla nueva: no cambia ni borra nada de lo existente.
    // El libro de los movimientos que ya existen NO se arma aquí: SHA-256 de Web Crypto es asíncrono y una
    // transacción de IndexedDB se cierra si esperas algo que no sea de IndexedDB. Lo arma reconcileLedger()
    // (ledger.ts) en lotes, en cuanto abre la app, como entradas 'genesis'.
    this.version(11).stores({ ledger: 'seq, ref, day' })

    // v12: rastro de préstamos y fiados (tabla nueva, no cambia nada de lo existente)
    this.version(12).stores({ trail: '++id, date' })

    // v13: Enfriador de compras (tabla nueva, no cambia nada de lo existente)
    this.version(13).stores({ wishes: '++id, due, status' })

    // Base nueva: solo Efectivo. La bienvenida arma el resto según los bancos y billeteras de cada persona.
    this.on('populate', (tx) => {
      tx.table('accounts').bulkAdd([{ name: 'Efectivo', kind: 'cash', currency: 'COP', balance: 0, rateToCop: 1 }])
    })

    // Al abrir, se arma (en segundo plano y por lotes) el libro de lo que ya existe y se anotan los cambios que
    // llegaron por respaldo/sincronización. Solo en el navegador.
    if (typeof window !== 'undefined') {
      this.on('ready', () => {
        setTimeout(() => {
          void import('./ledger').then((m) => m.reconcileLedger()).catch(() => undefined)
        }, 4000)
      })
    }
  }
}

export const db = new FinanceDB()

export const toCop = (a: Account) => a.balance * a.rateToCop
