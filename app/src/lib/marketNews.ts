import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query } from 'firebase/firestore'
import { fs } from './firebase'
import { LESSONS } from './lessons'

/**
 * Titulares de "Mercado hoy", escritos a mano por el equipo desde el panel Admin (no se copian de ningún medio).
 * Cada uno lleva un resumen en lenguaje sencillo, un enlace opcional a la fuente y una lección que lo explica.
 */
export interface NewsItem {
  id: string
  title: string
  summary: string
  /** Enlace a la fuente (https) o vacío */
  url: string
  source: string
  /** Id de una lección de `lessons.ts` o vacío */
  lesson: string
  /** Cuándo se publicó (ms) */
  at: number
}

export type NewsDraft = Pick<NewsItem, 'title' | 'summary' | 'url' | 'source' | 'lesson'>

export const MAX_TITLE = 120
export const MAX_SUMMARY = 400
/** Un titular más viejo que esto ya no se muestra. */
export const FRESH_DAYS = 10
/** Cuántos titulares se ven a la vez: pocos, para no abrumar. */
export const SHOW_MAX = 2
const CACHE_KEY = 'myfinance:market-news'
const CACHE_TTL = 60 * 60_000

export type CleanResult = { ok: true; draft: NewsDraft } | { ok: false; reason: string }

/** Revisa y limpia lo que escribe el admin antes de guardarlo. */
export function cleanNews(raw: Partial<Record<keyof NewsDraft, string>>): CleanResult {
  const title = (raw.title ?? '').trim().replace(/\s+/g, ' ')
  const summary = (raw.summary ?? '').trim()
  const source = (raw.source ?? '').trim()
  const url = (raw.url ?? '').trim()
  const lesson = (raw.lesson ?? '').trim()
  if (!title) return { ok: false, reason: 'Escribe el titular.' }
  if (title.length > MAX_TITLE) return { ok: false, reason: `El titular es muy largo (máximo ${MAX_TITLE} letras).` }
  if (!summary) return { ok: false, reason: 'Escribe qué significa para la gente, en pocas palabras.' }
  if (summary.length > MAX_SUMMARY) return { ok: false, reason: `El resumen es muy largo (máximo ${MAX_SUMMARY} letras).` }
  if (source.length > 40) return { ok: false, reason: 'El nombre de la fuente es muy largo.' }
  if (url) {
    try {
      if (new URL(url).protocol !== 'https:' || url.length > 300) throw new Error('x')
    } catch {
      return { ok: false, reason: 'El enlace debe empezar por https://' }
    }
  }
  if (lesson && !LESSONS.some((l) => l.id === lesson)) return { ok: false, reason: 'Esa lección no existe.' }
  return { ok: true, draft: { title, summary, url, source, lesson } }
}

/** Los titulares recientes, del más nuevo al más viejo, sin pasar de `SHOW_MAX`. */
export function freshNews(list: NewsItem[], now: number, max = SHOW_MAX): NewsItem[] {
  const from = now - FRESH_DAYS * 86_400_000
  return list
    .filter((n) => n.at >= from && n.at <= now + 60_000)
    .sort((a, b) => b.at - a.at)
    .slice(0, max)
}

/** El enlace de "Explícamelo": la lección del titular, o nulo si no trae ninguna. */
export const lessonLink = (n: Pick<NewsItem, 'lesson'>) => (n.lesson && LESSONS.some((l) => l.id === n.lesson) ? `/mas/logros?leccion=${encodeURIComponent(n.lesson)}` : null)

interface Cache {
  at: number
  items: NewsItem[]
}

function readCache(): Cache | null {
  try {
    const p = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Cache | null
    return p && typeof p.at === 'number' && Array.isArray(p.items) ? p : null
  } catch {
    return null
  }
}

const isItem = (x: unknown): x is NewsItem => !!x && typeof (x as NewsItem).id === 'string' && typeof (x as NewsItem).title === 'string' && typeof (x as NewsItem).at === 'number'

/** Titulares guardados en el teléfono (para mostrarlos al instante y sin internet). */
export const cachedNews = (): NewsItem[] => (readCache()?.items ?? []).filter(isItem)

/** Trae los titulares; usa lo guardado si tiene menos de una hora. Si falla, devuelve lo que haya guardado. */
export async function loadNews(now = Date.now(), force = false): Promise<NewsItem[]> {
  const c = readCache()
  if (!force && c && now - c.at < CACHE_TTL) return c.items.filter(isItem)
  try {
    const snap = await getDocs(query(collection(fs, 'marketNews'), orderBy('at', 'desc'), limit(8)))
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsItem, 'id'>) })).filter(isItem)
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ at: now, items }))
    } catch {
      /* sin almacenamiento */
    }
    return items
  } catch {
    return (c?.items ?? []).filter(isItem)
  }
}

/** Solo admin. */
export async function publishNews(draft: NewsDraft, now = Date.now()) {
  await addDoc(collection(fs, 'marketNews'), { ...draft, at: now })
}

/** Solo admin. */
export const removeNews = (id: string) => deleteDoc(doc(fs, 'marketNews', id))
