import { Newspaper, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { LESSONS } from '../lib/lessons'
import { cleanNews, loadNews, MAX_SUMMARY, MAX_TITLE, publishNews, removeNews, type NewsItem } from '../lib/marketNews'

const day = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })

/** Panel Admin: escribir los titulares de "Mercado hoy" (en palabras sencillas, con enlace a la fuente y una lección que los explique). */
export function AdminNews() {
  const [list, setList] = useState<NewsItem[]>([])
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [url, setUrl] = useState('')
  const [source, setSource] = useState('')
  const [lesson, setLesson] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const refresh = useCallback(async () => setList(await loadNews(Date.now(), true)), [])
  useEffect(() => {
    void loadNews(Date.now(), true).then(setList)
  }, [])

  const add = async () => {
    const r = cleanNews({ title, summary, url, source, lesson })
    if (!r.ok) return setMsg({ ok: false, text: r.reason })
    setBusy(true)
    setMsg(null)
    try {
      await publishNews(r.draft)
      setMsg({ ok: true, text: 'Publicado. La gente lo ve en "Mercado hoy" (se actualiza en menos de una hora).' })
      setTitle('')
      setSummary('')
      setUrl('')
      setSource('')
      setLesson('')
      await refresh()
    } catch {
      setMsg({ ok: false, text: 'No se pudo publicar. Revisa tu conexión y tu permiso de administrador.' })
    }
    setBusy(false)
  }

  const input = 'w-full rounded-xl border border-line bg-elevated px-3 py-2 text-sm'

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Newspaper size={16} className="text-brand-soft" /> Noticias de "Mercado hoy"
      </h2>
      <p className="mt-1 text-xs text-muted">Escríbelas con tus palabras: qué pasó y qué significa para un joven. Nada de "compra" ni "vende". La gente ve las 2 más recientes de los últimos 10 días.</p>

      <form
        className="mt-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault()
          void add()
        }}
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={MAX_TITLE} placeholder="Titular (ej. El dólar bajó esta semana)" aria-label="Titular" className={input} />
        <textarea value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={MAX_SUMMARY} rows={3} placeholder="Qué significa para ti, en pocas palabras" aria-label="Resumen" className={input} />
        <div className="grid grid-cols-2 gap-2">
          <input value={source} onChange={(e) => setSource(e.target.value)} maxLength={40} placeholder="Fuente (ej. Banco de la República)" aria-label="Fuente" className={input} />
          <select value={lesson} onChange={(e) => setLesson(e.target.value)} aria-label="Lección que lo explica" className={input}>
            <option value="">Sin lección</option>
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>
        <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder="Enlace a la fuente (https://…), opcional" aria-label="Enlace" className={input} />
        <button type="submit" disabled={busy || !title.trim() || !summary.trim()} className="w-full rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
          Publicar noticia
        </button>
      </form>

      {msg && (
        <p role={msg.ok ? 'status' : 'alert'} className={`mt-2 text-xs ${msg.ok ? 'text-income' : 'text-expense'}`}>
          {msg.text}
        </p>
      )}

      <ul className="mt-3 space-y-1.5">
        {list.map((n) => (
          <li key={n.id} className="flex items-center justify-between gap-2 rounded-xl bg-elevated px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">
              <span className="text-xs text-muted">{day.format(n.at)} · </span>
              {n.title}
            </span>
            <button
              aria-label={`Borrar la noticia ${n.title}`}
              onClick={() => {
                if (window.confirm('¿Borrar esta noticia?')) void removeNews(n.id).then(refresh).catch(() => setMsg({ ok: false, text: 'No se pudo borrar. Revisa tu conexión.' }))
              }}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-muted"
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
        {!list.length && <li className="text-xs text-muted">Aún no hay noticias publicadas.</li>}
      </ul>
    </section>
  )
}
