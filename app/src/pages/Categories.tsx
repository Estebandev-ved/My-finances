import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { addCategory, deleteCategory, ensureCategories, renameCategory, type CatType, DEFAULT_CATEGORIES } from '../lib/categories'
import { db, type Category } from '../lib/db'

const TITLES: Record<CatType, string> = { income: 'Ingresos', expense: 'Gastos' }

/** Crear, renombrar y borrar las categorías de ingresos y gastos. */
export function CategoriesPage() {
  const rows = useLiveQuery(() => db.categories.toArray())
  const [editing, setEditing] = useState<Category | null>(null)

  const list = (t: CatType) => (rows && rows.length > 0 ? rows.filter((c) => c.type === t).sort((a, z) => a.id - z.id) : DEFAULT_CATEGORIES[t].map((name, i) => ({ id: -1 - i, type: t, name })))

  return (
    <SubPage title="Categorías">
      <p className="text-sm text-muted">Ponles los nombres que usas tú. Si renombras una, también cambia en lo que ya anotaste. Las ventas de tus negocios usan el nombre de cada negocio.</p>
      {(['income', 'expense'] as const).map((t) => (
        <Group key={t} type={t} categories={list(t)} onEdit={setEditing} />
      ))}
      {editing && <EditSheet category={editing} onClose={() => setEditing(null)} />}
    </SubPage>
  )
}

function Group({ type, categories, onEdit }: { type: CatType; categories: Category[]; onEdit: (c: Category) => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const add = async () => {
    const r = await addCategory(type, name)
    if (r === 'ok') return setName('')
    setError(r === 'vacio' ? 'Escribe un nombre.' : 'Ya existe esa categoría.')
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <h2 className="h-mark font-display text-base font-bold">{TITLES[type]}</h2>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={`${c.id}-${c.name}`}
            onClick={async () => {
              await ensureCategories()
              const real = await db.categories.where('type').equals(type).filter((x) => x.name === c.name).first()
              if (real) onEdit(real)
            }}
            className="rounded-full border border-line bg-elevated px-3.5 py-1.5 text-xs font-medium active:scale-95"
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={name} onChange={(e) => (setName(e.target.value), setError(''))} onKeyDown={(e) => e.key === 'Enter' && void add()} maxLength={24} placeholder={`Nueva categoría de ${TITLES[type].toLowerCase()}`} aria-label={`Nueva categoría de ${TITLES[type].toLowerCase()}`} className="min-w-0 flex-1 rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />
        <button onClick={() => void add()} aria-label="Agregar categoría" disabled={!name.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white disabled:bg-elevated disabled:text-muted">
          <Plus size={18} />
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-expense">
          {error}
        </p>
      )}
    </section>
  )
}

function EditSheet({ category, onClose }: { category: Category; onClose: () => void }) {
  const [name, setName] = useState(category.name)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)

  return (
    <Sheet title="Editar categoría" onClose={onClose}>
      <label className="text-xs text-muted" htmlFor="cn">
        Nombre
      </label>
      <input id="cn" value={name} onChange={(e) => (setName(e.target.value), setError(''))} maxLength={24} className="mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none focus:border-brand" />
      {error && (
        <p role="alert" className="mt-2 text-sm text-expense">
          {error}
        </p>
      )}
      <button
        onClick={async () => {
          const r = await renameCategory(category, name)
          if (r === 'ok') return onClose()
          setError(r === 'vacio' ? 'Escribe un nombre.' : 'Ya existe esa categoría.')
        }}
        disabled={!name.trim()}
        className="mt-4 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted"
      >
        Guardar
      </button>
      {confirm ? (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
          <span className="flex-1">¿Borrarla? Lo ya anotado conserva su nombre.</span>
          <button onClick={() => setConfirm(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
            No
          </button>
          <button
            onClick={async () => {
              await deleteCategory(category)
              onClose()
            }}
            className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-bg"
          >
            Borrar
          </button>
        </div>
      ) : (
        <button onClick={() => setConfirm(true)} className="mt-3 w-full py-2 text-xs text-muted">
          Borrar categoría
        </button>
      )}
    </Sheet>
  )
}
