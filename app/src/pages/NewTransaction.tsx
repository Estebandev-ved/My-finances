import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, Camera, Check, ClipboardPaste, CreditCard, Delete, Hash, ImageUp, MapPin, Minus, Plus, Snowflake, Store, X, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Avatar } from '../components/Character'
import { Cutout, SuccessStamp } from '../components/Scenes'
import { FlowScene } from '../components/FlowScene'
import { defaultAccountFor, isCrypto } from '../lib/accounts'
import { learnedCategory, parseBankMessage, rememberMerchant, type ParsedMessage } from '../lib/bankMessage'
import { suggestSplit, type Suggestion } from '../lib/goalsAssistant'
import { readReceiptText } from '../lib/ocr'
import { takeShared } from '../lib/shared'
import { useBusinesses } from '../lib/business'
import { useCategories } from '../lib/categories'
import { db, toCop, type Tx } from '../lib/db'
import { feel } from '../lib/feel'
import { formatCop } from '../lib/format'
import { useFeatures } from '../lib/features'
import { geoPref, getPlace, setGeoPref } from '../lib/geo'
import { compressImage, loadPhoto, removePhoto, savePhoto } from '../lib/receipts'
import { addTx, updateTx } from '../lib/transactions'
import { bogotaIso, todayIso } from '../lib/clock'
import { COOL_FROM, FEELINGS } from '../lib/cooler'
import { readBigSpendInfo, type BigSpendInfo } from '../lib/bigSpend'

type TxType = Tx['type']

const TYPES: { id: TxType; label: string; icon: LucideIcon; text: string; bg: string }[] = [
  { id: 'income', label: 'Ingreso', icon: ArrowUp, text: 'text-income', bg: 'bg-income' },
  { id: 'expense', label: 'Gasto', icon: ArrowDown, text: 'text-expense', bg: 'bg-expense' },
  { id: 'sale', label: 'Venta', icon: Store, text: 'text-brand-soft', bg: 'bg-brand' },
]

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'] as const
const MAX_DIGITS = 9

const isType = (v: string | null): v is TxType => v === 'income' || v === 'expense' || v === 'sale'

/** Ruta /nuevo (crear) o /nuevo?id=N (editar). */
export function NewTransaction() {
  const [params] = useSearchParams()
  const id = Number(params.get('id')) || 0
  const existing = useLiveQuery(() => (id ? db.transactions.get(id) : undefined), [id])

  if (id && existing === undefined) return <div className="min-h-dvh" />
  return <TxForm key={id} initial={id ? existing : undefined} />
}

function TxForm({ initial }: { initial?: Tx }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const allTxs = useLiveQuery(() => db.transactions.toArray())
  const debts = useLiveQuery(() => db.debts.toArray())
  const editing = !!initial
  const { on: feat } = useFeatures()
  const businesses = useBusinesses() ?? []
  const saleKey = businesses.map((b) => b.saleCat).join('|')
  const incomeCats = useCategories('income')
  const expenseCats = useCategories('expense')
  // Lo que más usas va primero y viene elegido: en la mayoría de los casos basta con el monto y Guardar
  const usage = useMemo(() => {
    const byCat = new Map<string, number>()
    const lastAccount = new Map<TxType, { at: number; id: number }>()
    let lastExpense: { at: number; cardId?: number } | undefined
    for (const t of allTxs ?? []) {
      if (t.type === 'expense' && (!lastExpense || t.date > lastExpense.at)) lastExpense = { at: t.date, cardId: t.cardId }
      byCat.set(`${t.type}:${t.category}`, (byCat.get(`${t.type}:${t.category}`) ?? 0) + 1)
      const prev = lastAccount.get(t.type)
      if (!prev || t.date > prev.at) lastAccount.set(t.type, { at: t.date, id: t.accountId })
    }
    return { byCat, lastAccount, lastCardId: lastExpense?.cardId }
  }, [allTxs])
  const cats = (t: TxType) => {
    const list = t === 'sale' ? businesses.map((b) => b.saleCat) : t === 'income' ? [...incomeCats, ...(feat.business ? businesses.map((b) => b.saleCat).filter((c) => !incomeCats.includes(c)) : [])] : [...expenseCats, ...(feat.business ? businesses.map((b) => b.costCat) : [])]
    return initial ? list : [...list].sort((a, z) => (usage.byCat.get(`${t}:${z}`) ?? 0) - (usage.byCat.get(`${t}:${a}`) ?? 0))
  }

  const initialType = params.get('tipo')
  // Mensaje del banco compartido a la app (ruta /nuevo?texto=...)
  const [shared] = useState<ParsedMessage | null>(() => (initial ? null : parseBankMessage([params.get('titulo'), params.get('texto')].filter(Boolean).join(' '))))
  const [type, setType] = useState<TxType>(initial?.type ?? (isType(initialType) ? initialType : (shared?.type ?? 'expense')))
  const [digits, setDigits] = useState(initial ? String(initial.amount) : shared ? String(shared.amount).slice(0, MAX_DIGITS) : '')
  const [category, setCategory] = useState<string | null>(initial?.category ?? params.get('cat') ?? learnedCategory(shared?.merchant) ?? null)
  const [accountId, setAccountId] = useState<number | null>(initial?.cardId != null ? null : (initial?.accountId ?? null))
  // undefined = no ha elegido: si el último gasto fue con tarjeta, esa viene elegida. null = eligió una cuenta.
  const [cardChoice, setCardChoice] = useState<number | null | undefined>(initial?.cardId ?? (initial ? null : undefined))
  const [bank, setBank] = useState<string | undefined>(shared?.bank)
  const [merchant, setMerchant] = useState<string | undefined>(shared?.merchant)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [note, setNote] = useState(initial?.note ?? shared?.merchant ?? '')
  // Día del movimiento (hora de Colombia). Si no lo cambias, se conserva la hora original.
  const [dayIso, setDayIso] = useState(() => bogotaIso(initial?.date ?? Date.now()))
  const [mood, setMood] = useState<string>(initial?.mood ?? '')
  const [tags, setTags] = useState<string[]>(initial?.tags ?? [])
  const [tagInput, setTagInput] = useState('')
  const [items, setItems] = useState<Record<number, number>>(() => Object.fromEntries((initial?.items ?? []).map((i) => [i.productId, i.qty])))
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [useGeo, setUseGeo] = useState(() => (editing ? !!initial?.place : geoPref()))
  const [place, setPlace] = useState(initial?.place)
  const [saved, setSaved] = useState<{ amount: number; type: TxType; split?: Suggestion[]; big?: BigSpendInfo & { id: number }; account?: { label: string; before: number; after: number } } | null>(null)
  // Metas que la persona desmarca en la propuesta de apartar
  const [skipped, setSkipped] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const captureRef = useRef<HTMLInputElement>(null)
  const sharedHandled = useRef(false)
  const [reading, setReading] = useState(false)
  const [readMsg, setReadMsg] = useState('')

  const amount = Number(digits || 0)
  const meta = TYPES.find((t) => t.id === type)!
  const visibleTypes = TYPES.filter((t) => t.id !== 'sale' || feat.business || type === 'sale')
  const cat = category && cats(type).includes(category) ? category : (cats(type)[0] ?? '')
  const bankAccount = bank ? accounts?.find((a) => a.name.toLowerCase().includes(bank)) : undefined
  const usualAccount = initial ? undefined : accounts?.find((a) => a.id === usage.lastAccount.get(type)?.id)
  // Tarjetas de crédito (deudas de tipo tarjeta): un gasto con tarjeta suma a lo que debes en vez de bajar una cuenta
  const cards = (debts ?? []).filter((d) => d.kind === 'card')
  const usualCardId = initial || bank ? undefined : usage.lastCardId
  const card = type === 'expense' ? cards.find((c) => c.id === (cardChoice === undefined ? usualCardId : (cardChoice ?? undefined))) : undefined
  const account = card ? undefined : (accounts?.find((a) => a.id === accountId) ?? bankAccount ?? usualAccount ?? (accounts ? defaultAccountFor(accounts, type) : undefined))
  const cardBefore = card && initial?.cardId === card.id ? initial.amount : 0
  const overLimit = !!card?.limit && card.owed - cardBefore + amount > card.limit
  const priorEffect = initial && account?.id === initial.accountId ? (initial.type === 'expense' ? -initial.amount : initial.amount) : 0
  const available = account ? account.balance * account.rateToCop - priorEffect : 0
  const overdraft = type === 'expense' && !!account && available < amount
  const canSave = amount > 0 && (!!account || !!card) && !saved && !saving && cat !== ''

  // Productos del negocio de la categoría elegida (solo en ventas)
  const business = type === 'sale' ? businesses.find((b) => b.saleCat === cat) : undefined
  const products = useLiveQuery(() => (business ? db.products.where('business').equals(business.id).toArray() : []), [business?.id])

  const knownTags = useMemo(() => {
    const count = new Map<string, number>()
    for (const t of allTxs ?? []) for (const g of t.tags ?? []) count.set(g, (count.get(g) ?? 0) + 1)
    return [...count].sort((a, z) => z[1] - a[1]).map(([g]) => g).filter((g) => !tags.includes(g)).slice(0, 6)
  }, [allTxs, tags])

  // Foto ya guardada al editar
  useEffect(() => {
    if (!initial?.hasPhoto) return
    let url: string | null = null
    let cancelled = false
    void loadPhoto(initial.id).then((b) => {
      if (b && !cancelled) {
        url = URL.createObjectURL(b)
        setPhotoUrl(url)
      }
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [initial])

  const press = useCallback((k: (typeof KEYS)[number]) => {
    setDigits((d) => {
      if (k === 'del') return d.slice(0, -1)
      const next = (d + k).replace(/^0+/, '')
      return next.length > MAX_DIGITS ? d : next
    })
  }, [])

  const addTag = (raw: string) => {
    const t = raw.trim().replace(/^#/, '').toLowerCase().slice(0, 20)
    if (t && !tags.includes(t) && tags.length < 6) setTags([...tags, t])
    setTagInput('')
  }

  const changeQty = (productId: number, delta: number, price: number) => {
    const next = { ...items, [productId]: Math.max(0, (items[productId] ?? 0) + delta) }
    if (next[productId] === 0) delete next[productId]
    setItems(next)
    const total = (products ?? []).reduce((s, p) => s + p.price * (next[p.id] ?? 0), 0)
    if (total > 0 || delta !== 0) setDigits(total > 0 ? String(total) : '')
    void price
  }

  const onPhoto = async (file?: File) => {
    if (!file) return
    try {
      const blob = await compressImage(file)
      if (photoUrl && photo) URL.revokeObjectURL(photoUrl)
      setPhoto(blob)
      setPhotoRemoved(false)
      setPhotoUrl(URL.createObjectURL(blob))
    } catch {
      setNotice('No se pudo leer esa foto.')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const applyParsed = (m: ParsedMessage) => {
    setType(m.type)
    setDigits(String(m.amount).slice(0, MAX_DIGITS))
    setBank(m.bank)
    setAccountId(null)
    setMerchant(m.merchant)
    if (m.merchant) setNote(m.merchant)
    setCategory(learnedCategory(m.merchant) ?? null)
  }

  const usePasted = () => {
    const m = parseBankMessage(pasteText)
    if (!m) {
      setNotice('No encontré un monto en ese mensaje.')
      return
    }
    setNotice('')
    applyParsed(m)
    setPasteOpen(false)
    setPasteText('')
  }

  /** Foto o captura de un comprobante: queda adjunta como recibo y se intenta leer el monto y a quién. */
  const readImage = async (file: File, fill = true) => {
    void onPhoto(file)
    if (!fill) return
    setReading(true)
    setReadMsg('')
    try {
      const m = parseBankMessage(await readReceiptText(file))
      if (m) {
        applyParsed(m)
        setReadMsg('Leí el comprobante. Revisa que todo esté bien y guarda.')
      } else setReadMsg('Dejé la imagen como recibo, pero no pude leer el monto. Escríbelo tú.')
    } catch {
      setReadMsg('Dejé la imagen como recibo. Para leerla necesito internet (solo la primera vez).')
    } finally {
      setReading(false)
    }
  }

  // Compartido desde otra app (Nequi, el banco, la galería): texto y/o imagen del comprobante
  useEffect(() => {
    if (initial || params.get('compartido') !== '1' || sharedHandled.current) return
    sharedHandled.current = true
    void takeShared().then(({ file, text }) => {
      const m = text ? parseBankMessage(text) : null
      if (m) applyParsed(m)
      if (file) void readImage(file, !m)
      else if (!m) setReadMsg('Me llegó algo, pero no encontré un monto. Escríbelo tú.')
    })
    // solo al abrir la pantalla
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleGeo = () => {
    const next = !useGeo
    setUseGeo(next)
    if (!editing) setGeoPref(next)
    if (!next) setPlace(undefined)
  }

  const save = useCallback(async () => {
    if (!canSave || (!account && !card)) return
    setSaving(true)
    let where = place
    if (useGeo && !where) {
      where = (await getPlace()) ?? undefined
      if (!where) setNotice('No pude obtener tu ubicación; guardé el movimiento sin ella.')
    }
    const itemList = Object.entries(items).map(([productId, qty]) => ({ productId: Number(productId), qty }))
    const keepPhoto = !!photo || (!!initial?.hasPhoto && !photoRemoved)
    // Un ingreso con la categoría de un negocio es una venta de ese negocio
    const saveType: TxType = type === 'income' && saleKey.split('|').includes(cat) ? 'sale' : type
    const data = {
      type: saveType,
      amount,
      category: cat,
      accountId: card ? 0 : account!.id,
      cardId: card?.id,
      note: note.trim() || undefined,
      date: dayIso === bogotaIso(initial?.date ?? Date.now()) ? (initial?.date ?? Date.now()) : Date.parse(`${dayIso}T12:00:00-05:00`),
      tags: tags.length ? tags : undefined,
      place: useGeo ? where : undefined,
      hasPhoto: keepPhoto || undefined,
      items: type === 'sale' && itemList.length ? itemList : undefined,
      oneOff: initial?.oneOff,
      mood: type === 'expense' && mood ? mood : undefined,
    }
    try {
      let id: number
      if (initial) {
        await updateTx(initial, data)
        id = initial.id
      } else {
        id = await addTx(data)
        if (merchant && type !== 'sale') rememberMerchant(merchant, cat)
      }
      if (photo) await savePhoto(id, photo)
      else if (photoRemoved) await removePhoto(id)
      feel.coin()
      // Para animar el recorrido de la plata (al editar no: solo cambia un movimiento ya hecho)
      const before = account ? toCop(account) : 0
      // Si entró plata y hay metas abiertas, el asistente propone cuánto apartar poco a poco
      const split = !initial && type === 'income' && feat.goals ? suggestSplit(amount, await db.goals.toArray()) : []
      // Un gasto grande: en vez de dejar solo el número malo, un mensaje amable y un plan por día
      const info = !initial && type === 'expense' ? await readBigSpendInfo(amount) : undefined
      setSaved({ amount, type, split, big: info?.big ? { ...info, id } : undefined, account: initial || !account ? undefined : { label: account.name, before, after: type === 'expense' ? before - amount : before + amount } })
    } catch {
      setNotice('No se pudo guardar. Intenta de nuevo.')
      setSaving(false)
    }
  }, [feat.goals, canSave, account, card, place, useGeo, items, photo, initial, photoRemoved, type, amount, cat, note, tags, merchant, dayIso, mood, saleKey])

  // Teclado físico (útil en computador): dígitos, borrar y Enter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (/^[0-9]$/.test(e.key)) press(e.key as (typeof KEYS)[number])
      else if (e.key === 'Backspace') press('del')
      else if (e.key === 'Enter') void save()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, save])

  useEffect(() => {
    if (!saved || saved.split?.length || saved.big) return
    const t = window.setTimeout(() => navigate(editing ? '/movimientos' : '/', { replace: true }), saved.account ? 3600 : notice ? 2400 : 1400)
    return () => clearTimeout(t)
  }, [saved, navigate, editing, notice])

  if (saved) {
    const goHome = () => navigate(editing ? '/movimientos' : '/', { replace: true })
    const split = saved.split ?? []
    const chosen = split.filter((s) => !skipped.includes(s.goal.id))
    const chosenTotal = chosen.reduce((s, x) => s + x.amount, 0)
    const applySplit = async () => {
      await db.transaction('rw', db.goals, async () => {
        for (const s of chosen) {
          const g = await db.goals.get(s.goal.id)
          if (g) await db.goals.update(g.id, { saved: Math.min(g.target, g.saved + s.amount) })
        }
      })
      if (chosen.length) feel.coin()
      goHome()
    }
    return (
      <div onClick={split.length || saved.big ? undefined : goHome} className="fade-in fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg px-6 text-center">
        {saved.account ? (
          <>
            <FlowScene
              tone={saved.type === 'expense' ? 'out' : 'in'}
              amount={saved.amount}
              from={saved.type === 'expense' ? saved.account : undefined}
              to={saved.type === 'expense' ? undefined : saved.account}
            />
            {split.length === 0 && (
              <div className="sc-hop-slow mt-2">
                <Cutout name="rufo" mood="happy" className="w-24" />
              </div>
            )}
          </>
        ) : (
          <SuccessStamp title={editing ? '¡Actualizado!' : '¡Guardado!'} detail={`${saved.type === 'expense' ? '−' : '+'}${formatCop(saved.amount)}`} tone={saved.type === 'expense' ? 'expense' : 'income'} />
        )}
        {notice && <p className="rise mt-3 max-w-xs text-xs text-warn">{notice}</p>}
        {saved.big && (
          <section className="rise mt-4 w-full max-w-sm rounded-2xl border border-line bg-surface p-4 text-left" aria-label="Un gasto grande">
            <h2 className="font-display text-sm font-bold">Un gasto grande pasa</h2>
            <p className="mt-1 text-xs text-muted">Anotarlo ya es ganar: así sabes en qué punto estás. ¿Fue algo de una sola vez? Si sí, no lo contamos para tus avisos ni tu proyección.</p>
            <p className="tabular mt-2 rounded-xl bg-elevated p-3 text-xs">
              {saved.big.perDay === null
                ? 'Cuéntame cuánto te entra en Más → Mi ingreso y te digo cuánto te queda por día.'
                : saved.big.perDay === 0
                  ? 'Este ciclo quedó apretado, y está bien. Lo que cuenta es seguir anotando.'
                  : `Para cerrar este ciclo bien te quedan ${formatCop(saved.big.perDay)} por día (faltan ${saved.big.daysLeft} días).`}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={goHome} className="rounded-xl bg-elevated py-2.5 text-sm font-semibold">
                Es normal
              </button>
              <button
                onClick={async () => {
                  await db.transactions.update(saved.big!.id, { oneOff: true })
                  goHome()
                }}
                className="rounded-xl bg-brand py-2.5 text-sm font-bold text-white"
              >
                Fue de una vez
              </button>
            </div>
          </section>
        )}
        {split.length > 0 && (
          <section className="rise mt-4 w-full max-w-sm rounded-2xl border border-income/30 bg-surface p-4 text-left" aria-label="Apartar para tus metas">
            <h2 className="font-display text-sm font-bold">¿Aparto un poquito para tus metas?</h2>
            <p className="mt-0.5 text-[11px] text-muted">Con lo que te llegó, esto no te duele y te acerca. Es una reserva en la app: la plata sigue en tu cuenta.</p>
            <ul className="mt-2 divide-y divide-line">
              {split.map((s) => {
                const on = !skipped.includes(s.goal.id)
                return (
                  <li key={s.goal.id}>
                    <button onClick={() => setSkipped(on ? [...skipped, s.goal.id] : skipped.filter((x) => x !== s.goal.id))} role="checkbox" aria-checked={on} className="flex w-full items-center gap-3 py-2 text-left">
                      <span className={`flex size-5 shrink-0 items-center justify-center rounded-md border-2 ${on ? 'border-income bg-income text-bg' : 'border-line'}`}>{on && <Check size={12} strokeWidth={3} />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{s.goal.name}</span>
                        <span className="block text-[11px] text-muted">{s.why}</span>
                      </span>
                      <span className="tabular text-sm font-bold text-income">{formatCop(s.amount)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={goHome} className="rounded-xl bg-elevated py-2.5 text-sm font-semibold">
                Ahora no
              </button>
              <button onClick={() => void applySplit()} disabled={chosen.length === 0} className="rounded-xl bg-income py-2.5 text-sm font-bold text-bg disabled:opacity-40">
                Apartar {formatCop(chosenTotal)}
              </button>
            </div>
          </section>
        )}
      </div>
    )
  }

  const chip = (on: boolean) => `rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${on ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-surface text-muted'}`

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 12px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
      <header className="flex items-center gap-3">
        <button aria-label="Cerrar" onClick={() => navigate(-1)} className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-muted">
          <X size={18} />
        </button>
        <h1 className="flex-1 font-display text-lg font-bold">{editing ? 'Editar movimiento' : 'Registrar movimiento'}</h1>
        <Avatar name="rufo" size={40} />
      </header>

      <div role="tablist" className="mt-4 grid gap-1 rounded-2xl border border-line bg-surface p-1" style={{ gridTemplateColumns: `repeat(${visibleTypes.length}, minmax(0, 1fr))` }}>
        {visibleTypes.map((t) => {
          const on = t.id === type
          return (
            <button key={t.id} role="tab" aria-selected={on} onClick={() => setType(t.id)} className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition-colors ${on ? `${t.bg} text-bg` : 'text-muted'}`}>
              <t.icon size={15} />
              {t.label}
            </button>
          )
        })}
      </div>

      {!editing && (
        <div className="mt-3">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setPasteOpen(!pasteOpen)} aria-expanded={pasteOpen} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-2 text-xs font-medium text-brand-soft">
              <ClipboardPaste size={14} /> Pegar mensaje
            </button>
            <button onClick={() => captureRef.current?.click()} disabled={reading} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-2 text-xs font-medium text-brand-soft disabled:opacity-60">
              <ImageUp size={14} /> {reading ? 'Leyendo…' : 'Subir captura'}
            </button>
          </div>
          <input
            ref={captureRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void readImage(f)
              e.target.value = ''
            }}
          />
          {readMsg && (
            <p role="status" className="mt-2 text-center text-[11px] text-income">
              {readMsg}
            </p>
          )}
          {pasteOpen && (
            <div className="mt-2 space-y-2 rounded-2xl border border-line bg-surface p-3">
              <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} rows={3} placeholder="Pega aquí el SMS o correo del banco" aria-label="Mensaje del banco" className="w-full resize-none rounded-xl border border-line bg-elevated px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-brand" />
              <button onClick={usePasted} disabled={!pasteText.trim()} className="w-full rounded-xl bg-brand py-2 text-sm font-bold text-white disabled:bg-elevated disabled:text-muted">
                Llenar movimiento
              </button>
              {notice && <p role="status" className="text-center text-xs text-warn">{notice}</p>}
            </div>
          )}
          {shared && !pasteOpen && <p className="mt-2 text-center text-[11px] text-income">Llené esto con el mensaje del banco. Revísalo y guarda.</p>}
        </div>
      )}

      <div className="py-4 text-center">
        <p className={`tabular font-display text-5xl font-bold tracking-tight ${amount ? meta.text : 'text-line'}`}>{formatCop(amount)}</p>
        {overdraft && <p className="mt-1 text-xs text-warn">Esta cuenta quedaría en negativo.</p>}
      </div>

      <div className="flex flex-wrap justify-center gap-2" aria-label="Categoría">
        {cats(type).map((c) => (
          <button key={c} onClick={() => setCategory(c)} aria-pressed={c === cat} className={chip(c === cat)}>
            {c}
          </button>
        ))}
      </div>

      {type === 'sale' && businesses.length === 0 && (
        <p className="mt-3 rounded-2xl border border-warn/40 bg-warn/10 p-3 text-center text-xs">
          Para anotar una venta primero crea tu negocio en la pestaña{' '}
          <Link to="/negocios" className="font-semibold text-brand-soft">
            Negocios
          </Link>
          .
        </p>
      )}

      {products && products.length > 0 && (
        <div className="mt-3 space-y-1.5 rounded-2xl border border-line bg-surface p-3" aria-label="Productos vendidos">
          <p className="text-[11px] text-muted">¿Qué vendiste? (descuenta inventario)</p>
          {products.map((p) => (
            <div key={p.id} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">
                {p.name} <span className="tabular text-xs text-muted">{formatCop(p.price)}</span>
              </span>
              <button aria-label={`Quitar ${p.name}`} onClick={() => changeQty(p.id, -1, p.price)} className="flex size-8 items-center justify-center rounded-full bg-elevated">
                <Minus size={14} />
              </button>
              <span className="tabular w-5 text-center font-semibold">{items[p.id] ?? 0}</span>
              <button aria-label={`Agregar ${p.name}`} onClick={() => changeQty(p.id, 1, p.price)} className="flex size-8 items-center justify-center rounded-full bg-brand text-white">
                <Plus size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap justify-center gap-2" aria-label="Cuenta">
        {accounts?.filter((a) => feat.investing || !isCrypto(a) || a.balance !== 0 || a.id === account?.id).map((a) => (
          <button key={a.id} onClick={() => { setAccountId(a.id); setCardChoice(null) }} aria-pressed={a.id === account?.id} className={`flex items-center gap-1.5 ${chip(false)} ${a.id === account?.id ? '!border-ink/60 !bg-elevated !text-ink' : ''}`}>
            {a.id === account?.id && <Check size={12} />}
            {a.name}
          </button>
        ))}
        {type === 'expense' &&
          cards.map((c) => (
            <button key={`card${c.id}`} onClick={() => setCardChoice(c.id)} aria-pressed={c.id === card?.id} className={`flex items-center gap-1.5 ${chip(false)} ${c.id === card?.id ? '!border-ink/60 !bg-elevated !text-ink' : ''}`}>
              {c.id === card?.id ? <Check size={12} /> : <CreditCard size={12} />}
              {c.name}
            </button>
          ))}
      </div>
      {type === 'expense' && (
        <p className="mx-auto mt-2 max-w-sm text-center text-[11px] text-muted">
          {card ? (
            <>
              <b className="text-ink">Con tarjeta {card.name}:</b> el gasto se anota hoy y se suma a lo que debes en la tarjeta. Tu saldo no baja hasta que pagues la tarjeta (en Patrimonio → Mis deudas → Pagar).
              {overLimit && <span className="mt-1 block text-warn">Con este gasto te pasarías del cupo ({formatCop(card.limit ?? 0)}).</span>}
            </>
          ) : cards.length > 0 ? (
            'Si pagaste con tarjeta de crédito, tócala arriba: se suma a tu deuda sola.'
          ) : (
            <>
              ¿Pagas con tarjeta de crédito? <Link to="/mas/patrimonio" className="font-semibold underline">Agrégala como deuda</Link> y aquí podrás elegirla.
            </>
          )}
        </p>
      )}

      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={60} placeholder="Nota (opcional)" className="mt-3 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />

      {type === 'expense' && (
        <div className="mt-3">
          <p className="text-xs text-muted">¿Cómo te sentías al gastar? (opcional, solo para ti)</p>
          <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Cómo te sentías">
            {FEELINGS.map((f) => (
              <button key={f.id} type="button" aria-pressed={mood === f.id} onClick={() => setMood(mood === f.id ? '' : f.id)} className={`min-h-11 rounded-full border px-3 text-sm ${mood === f.id ? 'border-brand bg-brand/15 font-semibold' : 'border-line bg-surface'}`}>
                <span aria-hidden="true">{f.emoji}</span> {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {type === 'expense' && !initial && amount >= COOL_FROM && (
        <Link to={`/mas/enfriador?nuevo=1&precio=${amount}&nombre=${encodeURIComponent(note.trim().slice(0, 60))}`} className="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm active:bg-elevated">
          <Snowflake size={16} className="shrink-0 text-brand-soft" />
          <span className="min-w-0 flex-1">
            ¿Fue un antojo? <b>Piénsalo unos días</b> en el Enfriador antes de gastar.
          </span>
        </Link>
      )}

      <label className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm">
        <span className="text-muted">Fecha del movimiento</span>
        <input type="date" value={dayIso} max={todayIso()} onChange={(e) => e.target.value && setDayIso(e.target.value)} className="bg-transparent text-right outline-none" />
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {tags.map((t) => (
          <button key={t} onClick={() => setTags(tags.filter((x) => x !== t))} className="flex items-center gap-1 rounded-full bg-elevated px-2.5 py-1 text-xs" aria-label={`Quitar etiqueta ${t}`}>
            #{t} <X size={11} className="text-muted" />
          </button>
        ))}
        <div className="flex min-w-28 flex-1 items-center gap-1 rounded-xl border border-line bg-surface px-3">
          <Hash size={13} className="text-muted" />
          <input
            value={tagInput}
            onChange={(e) => (e.target.value.endsWith(',') ? addTag(e.target.value.slice(0, -1)) : setTagInput(e.target.value))}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag(tagInput))}
            onBlur={() => tagInput && addTag(tagInput)}
            placeholder="Etiquetas"
            aria-label="Etiquetas"
            maxLength={20}
            className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-muted"
          />
        </div>
      </div>
      {knownTags.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {knownTags.map((t) => (
            <button key={t} onClick={() => addTag(t)} className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-muted">
              +#{t}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => fileRef.current?.click()} className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface py-2.5 text-xs font-medium">
          <Camera size={15} className="text-brand-soft" /> {photoUrl && !photoRemoved ? 'Cambiar foto' : 'Foto del recibo'}
        </button>
        <button onClick={toggleGeo} aria-pressed={useGeo} className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium ${useGeo ? 'border-income/50 bg-income/10 text-income' : 'border-line bg-surface'}`}>
          <MapPin size={15} className={useGeo ? '' : 'text-brand-soft'} /> {useGeo ? (place ? 'Lugar guardado' : 'Guardar lugar: sí') : 'Guardar lugar'}
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void onPhoto(e.target.files?.[0])} />
      {photoUrl && !photoRemoved && (
        <div className="relative mt-2 w-28">
          <img src={photoUrl} alt="Foto del recibo" className="h-28 w-28 rounded-xl border border-line object-cover" />
          <button
            aria-label="Quitar foto"
            onClick={() => {
              setPhoto(null)
              setPhotoRemoved(true)
            }}
            className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-expense text-bg"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div className="mt-auto pt-4">
        <div className="grid grid-cols-3 gap-2">
          {KEYS.map((k) => (
            <button key={k} onClick={() => press(k)} aria-label={k === 'del' ? 'Borrar' : k} className="flex h-12 items-center justify-center rounded-2xl bg-elevated font-display text-xl font-semibold transition-transform active:scale-95 active:bg-line">
              {k === 'del' ? <Delete size={22} /> : k}
            </button>
          ))}
        </div>
        <button onClick={() => void save()} disabled={!canSave} className="mt-3 w-full rounded-2xl bg-brand py-3.5 font-display text-base font-bold text-white shadow-lg shadow-brand/30 transition-all active:scale-[0.98] disabled:bg-elevated disabled:text-muted disabled:shadow-none">
          {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar'}
        </button>
      </div>
    </div>
  )
}
