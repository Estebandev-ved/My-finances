import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, Minus, PackagePlus, Plus, ShoppingBasket, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BusinessBadge } from '../components/BusinessBadge'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { useBusinesses } from '../lib/business'
import { db, type Account, type BusinessId, type Product, type Supply } from '../lib/db'
import { formatCop } from '../lib/format'
import { productMargin, restock } from '../lib/inventory'
import { parseNumber } from '../lib/savings'

const input = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'
const num = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 2 })

export function InventoryPage() {
  const supplies = useLiveQuery(() => db.supplies.toArray())
  const products = useLiveQuery(() => db.products.toArray())
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const businesses = useBusinesses()
  const [chosen, setBiz] = useState<BusinessId | null>(null)
  const biz = chosen ?? businesses?.[0]?.id ?? ''
  const [supply, setSupply] = useState<Supply | 'new' | null>(null)
  const [restocking, setRestocking] = useState<Supply | null>(null)
  const [product, setProduct] = useState<Product | 'new' | null>(null)

  const business = businesses?.find((b) => b.id === biz)
  const mySupplies = (supplies ?? []).filter((s) => s.business === biz)
  const myProducts = (products ?? []).filter((p) => p.business === biz)
  const low = mySupplies.filter((s) => s.stock <= s.minStock)

  return (
    <SubPage title="Inventario">
      {businesses && businesses.length === 0 && (
        <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">
          Primero crea tu negocio para llevar su inventario.{' '}
          <Link to="/negocios" className="font-semibold text-brand-soft">
            Crear negocio
          </Link>
        </p>
      )}
      <div role="tablist" className="grid gap-1 rounded-2xl border border-line bg-surface p-1" style={{ gridTemplateColumns: `repeat(${Math.max(1, businesses?.length ?? 1)}, minmax(0, 1fr))` }}>
        {(businesses ?? []).map((b) => (
          <button key={b.id} role="tab" aria-selected={biz === b.id} onClick={() => setBiz(b.id)} className={`flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold ${biz === b.id ? 'bg-brand text-white' : 'text-muted'}`}>
            <BusinessBadge b={b} size={24} />
            {b.label}
          </button>
        ))}
      </div>

      {low.length > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-2xl border border-warn/40 bg-warn/10 p-3 text-xs">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" />
          <span>
            Por comprar: <b>{low.map((s) => s.name).join(', ')}</b>
          </span>
        </p>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="h-mark font-display text-base font-bold">Insumos</h2>
          <button onClick={() => setSupply('new')} disabled={!business} className="flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white active:scale-95">
            <Plus size={14} /> Insumo
          </button>
        </div>
        {mySupplies.length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Agrega lo que usas para {business?.label.toLowerCase() ?? 'tu negocio'}: hielo, jarabe, vasos…</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {mySupplies.map((s) => {
              const isLow = s.stock <= s.minStock
              return (
                <li key={s.id}>
                  <button onClick={() => setSupply(s)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-elevated">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{s.name}</span>
                      <span className="block text-[11px] text-muted">
                        {formatCop(s.unitCost)} por {s.unit} · mínimo {num(s.minStock)}
                      </span>
                    </span>
                    <span className={`tabular text-sm font-bold ${isLow ? 'text-warn' : ''}`}>
                      {num(s.stock)} <span className="text-xs font-normal text-muted">{s.unit}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="h-mark font-display text-base font-bold">Productos y margen real</h2>
          <button onClick={() => setProduct('new')} disabled={!business} className="flex items-center gap-1 rounded-full bg-elevated px-3 py-1.5 text-xs font-bold active:scale-95">
            <Plus size={14} /> Producto
          </button>
        </div>
        {myProducts.length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface p-4 text-center text-sm text-muted">Crea un producto con su receta para saber cuánto te cuesta y cuánto ganas por unidad. Al vender, el inventario se descuenta solo.</p>
        ) : (
          <ul className="space-y-2">
            {myProducts.map((p) => {
              const m = productMargin(p, supplies ?? [])
              return (
                <li key={p.id}>
                  <button onClick={() => setProduct(p)} className="block w-full rounded-2xl border border-line bg-surface p-4 text-left active:bg-elevated">
                    <span className="flex items-baseline justify-between">
                      <span className="font-semibold">{p.name}</span>
                      <span className={`tabular font-display text-lg font-bold ${m.margin === null ? 'text-muted' : m.margin < 0 ? 'text-expense' : 'text-income'}`}>{m.margin === null ? '—' : `${m.margin.toFixed(0)}%`}</span>
                    </span>
                    <span className="tabular mt-1 flex justify-between text-xs text-muted">
                      <span>Precio {formatCop(p.price)}</span>
                      <span>Cuesta {formatCop(m.cost)}</span>
                      <span className={m.profit < 0 ? 'text-expense' : 'text-income'}>Ganas {formatCop(m.profit)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {supply && <SupplySheet supply={supply === 'new' ? undefined : supply} business={biz} onClose={() => setSupply(null)} onRestock={(s) => (setSupply(null), setRestocking(s))} />}
      {restocking && accounts && <RestockSheet supply={restocking} accounts={accounts} onClose={() => setRestocking(null)} />}
      {product && <ProductSheet product={product === 'new' ? undefined : product} business={biz} supplies={mySupplies} onClose={() => setProduct(null)} />}
    </SubPage>
  )
}

function SupplySheet({ supply, business, onClose, onRestock }: { supply?: Supply; business: BusinessId; onClose: () => void; onRestock: (s: Supply) => void }) {
  const [name, setName] = useState(supply?.name ?? '')
  const [unit, setUnit] = useState(supply?.unit ?? 'unid')
  const [stock, setStock] = useState(supply ? String(supply.stock) : '0')
  const [min, setMin] = useState(supply ? String(supply.minStock) : '1')
  const [cost, setCost] = useState(supply ? String(supply.unitCost) : '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const stockN = parseNumber(stock)
  const minN = parseNumber(min)
  const costN = parseNumber(cost)
  const valid = name.trim() !== '' && stockN !== null && minN !== null && costN !== null

  const save = async () => {
    if (!valid || stockN === null || minN === null || costN === null) return
    const data = { business, name: name.trim(), unit: unit.trim() || 'unid', stock: stockN, minStock: minN, unitCost: costN }
    if (supply) await db.supplies.update(supply.id, data)
    else await db.supplies.add(data)
    onClose()
  }

  return (
    <Sheet title={supply ? supply.name : 'Nuevo insumo'} onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="sn">
        Nombre
      </label>
      <input id="sn" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Ej. Hielo" className={input} />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted" htmlFor="su">
            Unidad
          </label>
          <input id="su" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={10} placeholder="kg, bolsa, unid" className={input} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="sc">
            Costo por unidad (COP)
          </label>
          <input id="sc" value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="0" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="ss">
            Tienes ahora
          </label>
          <input id="ss" value={stock} onChange={(e) => setStock(e.target.value)} inputMode="decimal" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="sm">
            Avisar si bajas de
          </label>
          <input id="sm" value={min} onChange={(e) => setMin(e.target.value)} inputMode="decimal" className={`tabular ${input}`} />
        </div>
      </div>
      <button onClick={() => void save()} disabled={!valid} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Guardar
      </button>
      {supply && (
        <>
          <button onClick={() => onRestock(supply)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-elevated py-3 text-sm font-semibold">
            <PackagePlus size={16} /> Compré más
          </button>
          {confirmDelete ? (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
              <span className="flex-1">¿Borrar este insumo?</span>
              <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
                No
              </button>
              <button
                onClick={async () => {
                  await db.supplies.delete(supply.id)
                  onClose()
                }}
                className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
              >
                Borrar
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmDelete(true)} className="mt-2 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
              <Trash2 size={13} /> Borrar insumo
            </button>
          )}
        </>
      )}
    </Sheet>
  )
}

function RestockSheet({ supply, accounts, onClose }: { supply: Supply; accounts: Account[]; onClose: () => void }) {
  const [qty, setQty] = useState('')
  const [total, setTotal] = useState('')
  const [accountId, setAccountId] = useState(accounts.find((a) => a.kind === 'cash')?.id ?? accounts[0]?.id)
  const [busy, setBusy] = useState(false)
  const qtyN = parseNumber(qty)
  const totalN = Number(total.replace(/\D/g, '') || 0)
  const valid = qtyN !== null && qtyN > 0 && totalN > 0 && accountId !== undefined

  return (
    <Sheet title={`Comprar ${supply.name}`} onClose={onClose}>
      <p className="text-xs text-muted">
        Tienes {num(supply.stock)} {supply.unit}. Se anota el gasto en la cuenta y se actualiza el costo por unidad.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted" htmlFor="rq">
            ¿Cuántas {supply.unit}?
          </label>
          <input id="rq" value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" className={`tabular ${input}`} />
        </div>
        <div>
          <label className="text-xs text-muted" htmlFor="rt">
            ¿Cuánto pagaste en total?
          </label>
          <input id="rt" value={totalN ? formatCop(totalN) : ''} onChange={(e) => setTotal(e.target.value.slice(0, 14))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">¿De qué cuenta salió?</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {accounts.map((a) => (
          <button key={a.id} onClick={() => setAccountId(a.id)} aria-pressed={accountId === a.id} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${accountId === a.id ? 'border-ink/60 bg-elevated text-ink' : 'border-line text-muted'}`}>
            {a.name}
          </button>
        ))}
      </div>
      <button
        onClick={async () => {
          if (!valid || busy || qtyN === null || accountId === undefined) return
          setBusy(true)
          try {
            await restock(supply, qtyN, totalN, accountId)
            onClose()
          } finally {
            setBusy(false)
          }
        }}
        disabled={!valid || busy}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted"
      >
        <ShoppingBasket size={16} /> Anotar compra
      </button>
    </Sheet>
  )
}

function ProductSheet({ product, business, supplies, onClose }: { product?: Product; business: BusinessId; supplies: Supply[]; onClose: () => void }) {
  const [name, setName] = useState(product?.name ?? '')
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const [recipe, setRecipe] = useState<{ supplyId: number; qty: string }[]>(product?.recipe.map((r) => ({ supplyId: r.supplyId, qty: String(r.qty) })) ?? [])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const priceN = Number(price.replace(/\D/g, '') || 0)
  const lines = recipe.map((r) => ({ supplyId: r.supplyId, qty: parseNumber(r.qty) ?? 0 })).filter((r) => r.qty > 0)
  const preview = productMargin({ id: 0, business, name, price: priceN, recipe: lines }, supplies)
  const valid = name.trim() !== '' && priceN > 0

  const setLine = (i: number, patch: Partial<{ supplyId: number; qty: string }>) => setRecipe(recipe.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  const save = async () => {
    if (!valid) return
    const data = { business, name: name.trim(), price: priceN, recipe: lines }
    if (product) await db.products.update(product.id, data)
    else await db.products.add(data)
    onClose()
  }

  return (
    <Sheet title={product ? product.name : 'Nuevo producto'} onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="pn">
        Nombre
      </label>
      <input id="pn" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Ej. Granizado grande" className={input} />
      <label className="mt-3 block text-xs text-muted" htmlFor="pp">
        Precio de venta (COP)
      </label>
      <input id="pp" value={priceN ? formatCop(priceN) : ''} onChange={(e) => setPrice(e.target.value.slice(0, 12))} inputMode="numeric" placeholder="$ 0" className={`tabular ${input}`} />

      <p className="mt-4 text-xs text-muted">Receta: ¿cuánto de cada insumo lleva UNA unidad?</p>
      {supplies.length === 0 && <p className="mt-1 text-[11px] text-warn">Primero agrega insumos para poder armar la receta.</p>}
      <ul className="mt-2 space-y-2">
        {recipe.map((r, i) => (
          <li key={i} className="flex items-center gap-2">
            <select value={r.supplyId} onChange={(e) => setLine(i, { supplyId: Number(e.target.value) })} aria-label="Insumo" className="min-w-0 flex-1 rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm outline-none">
              {supplies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.unit})
                </option>
              ))}
            </select>
            <input value={r.qty} onChange={(e) => setLine(i, { qty: e.target.value })} inputMode="decimal" aria-label="Cantidad" placeholder="0" className="tabular w-20 rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm outline-none focus:border-brand" />
            <button aria-label="Quitar insumo de la receta" onClick={() => setRecipe(recipe.filter((_, j) => j !== i))} className="flex size-9 items-center justify-center rounded-full bg-elevated text-muted">
              <Minus size={14} />
            </button>
          </li>
        ))}
      </ul>
      <button onClick={() => supplies[0] && setRecipe([...recipe, { supplyId: supplies[0].id, qty: '' }])} disabled={supplies.length === 0} className="mt-2 flex items-center gap-1 text-xs font-semibold text-brand-soft disabled:opacity-40">
        <Plus size={13} /> Agregar insumo
      </button>

      {priceN > 0 && (
        <p className="tabular mt-4 rounded-2xl bg-elevated p-3 text-center text-sm">
          Cuesta <b>{formatCop(preview.cost)}</b> · ganas <b className={preview.profit < 0 ? 'text-expense' : 'text-income'}>{formatCop(preview.profit)}</b>
          {preview.margin !== null && <span className="text-muted"> ({preview.margin.toFixed(0)}%)</span>}
        </p>
      )}

      <button onClick={() => void save()} disabled={!valid} className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        Guardar
      </button>
      {product &&
        (confirmDelete ? (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
            <span className="flex-1">¿Borrar este producto?</span>
            <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
              No
            </button>
            <button
              onClick={async () => {
                await db.products.delete(product.id)
                onClose()
              }}
              className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
            >
              Borrar
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="mt-2 flex w-full items-center justify-center gap-1.5 py-2 text-xs text-muted">
            <Trash2 size={13} /> Borrar producto
          </button>
        ))}
    </Sheet>
  )
}
