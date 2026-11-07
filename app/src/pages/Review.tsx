import { Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SubPage } from '../components/SubPage'
import { deleteReview, firstName, getMyReview, saveReview, type MyReview } from '../lib/review'
import { useSession } from '../lib/session'

const STATUS: Record<MyReview['status'], string> = {
  pending: 'La leímos o la vamos a leer. Si dejaste publicarla, la revisamos antes de mostrarla.',
  approved: 'Ya se ve en nuestra web. ¡Gracias!',
  hidden: 'No se muestra en la web, pero la leímos. ¡Gracias!',
}

/** Dejar, cambiar o borrar la reseña. Solo se publica en la web si la persona marca la casilla y el admin la aprueba. */
export function ReviewPage() {
  const { uid, name: fullName } = useSession()
  const [loaded, setLoaded] = useState(false)
  const [current, setCurrent] = useState<MyReview | null>(null)
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const [name, setName] = useState(firstName(fullName))
  const [publicOk, setPublicOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    getMyReview(uid)
      .then((r) => {
        if (r) {
          setCurrent(r)
          setStars(r.stars)
          setText(r.text)
          setName(r.name)
          setPublicOk(r.publicOk)
        }
      })
      .catch(() => setMsg('No pude cargar tu reseña. Revisa tu conexión.'))
      .finally(() => setLoaded(true))
  }, [uid])

  const canPublish = stars >= 3
  const save = async () => {
    setBusy(true)
    setMsg('')
    try {
      const res = await saveReview(uid, { stars, text, name, publicOk: canPublish && publicOk }, current?.status)
      setCurrent({ stars, text: text.trim(), name: firstName(name) || 'Anónimo', publicOk: res.publicOk, status: res.status })
      setMsg('¡Gracias! Tu opinión nos llegó.')
    } catch {
      setMsg('No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    setBusy(true)
    try {
      await deleteReview(uid)
      setCurrent(null)
      setStars(0)
      setText('')
      setPublicOk(false)
      setConfirmDelete(false)
      setMsg('Borramos tu reseña. Ya no aparece en la web.')
    } catch {
      setMsg('No se pudo borrar. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <SubPage title="Mi reseña">
      {!loaded ? (
        <p className="text-sm text-muted">Cargando…</p>
      ) : (
        <section className="space-y-4">
          <p className="text-sm text-muted">¿Cómo te ha parecido Myfinance? Sé sincero: nos sirve para mejorar.</p>
          {current && <p className="rounded-xl bg-elevated p-3 text-xs">{STATUS[current.status]}</p>}

          <div role="radiogroup" aria-label="Estrellas" className="flex justify-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} de 5`} onClick={() => setStars(n)} className="flex size-12 items-center justify-center active:scale-90">
                <Star size={34} strokeWidth={1.6} className={n <= stars ? 'fill-warn text-warn' : 'text-muted'} />
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="rv-text" className="block text-sm font-semibold">
              {stars > 0 && stars <= 2 ? '¿Qué te falló o qué cambiarías?' : '¿Qué te ha gustado o ayudado?'} <span className="font-normal text-muted">(opcional)</span>
            </label>
            <textarea id="rv-text" value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} rows={4} placeholder="En tus palabras, sin pena" className="mt-1 w-full resize-none rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />
            <p className="text-right text-xs text-muted">{text.length}/300</p>
          </div>

          {canPublish ? (
            <div className="space-y-3 rounded-2xl border border-line bg-surface p-3.5">
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={publicOk} onChange={(e) => setPublicOk(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]" />
                <span>Acepto que mi reseña se muestre en la web de Myfinance con el nombre que escriba abajo.</span>
              </label>
              {publicOk && (
                <div>
                  <label htmlFor="rv-name" className="block text-xs text-muted">
                    Nombre que se verá (puedes poner solo tu primer nombre o un apodo)
                  </label>
                  <input id="rv-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 30))} className="mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none focus:border-brand" />
                </div>
              )}
              <p className="text-xs text-muted">Si no marcas la casilla, solo la leemos nosotros para mejorar la app. Con 4 o 5 estrellas aparece enseguida en la web; la revisamos después y la podemos quitar si hace falta. Puedes borrarla cuando quieras desde aquí.</p>
            </div>
          ) : (
            stars > 0 && <p className="text-xs text-muted">Esto solo lo leemos nosotros, para arreglarlo. Gracias por decirlo.</p>
          )}

          {msg && (
            <p role="status" className="text-sm text-muted">
              {msg}
            </p>
          )}
          <button onClick={() => void save()} disabled={stars === 0 || busy} className="w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
            {busy ? 'Enviando…' : current ? 'Actualizar mi reseña' : 'Enviar'}
          </button>

          {current &&
            (confirmDelete ? (
              <div className="flex items-center gap-2 rounded-2xl border border-expense/40 bg-expense/10 p-3 text-sm">
                <span className="flex-1">¿Borrar tu reseña?</span>
                <button onClick={() => setConfirmDelete(false)} className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold">
                  No
                </button>
                <button onClick={() => void remove()} disabled={busy} className="rounded-lg bg-expense px-3 py-1.5 text-xs font-bold text-white">
                  Borrar
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="w-full text-center text-xs text-muted underline">
                Borrar mi reseña
              </button>
            ))}
        </section>
      )}
    </SubPage>
  )
}
