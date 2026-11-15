import { describe, expect, it, vi } from 'vitest'

vi.mock('../firebase', () => ({ fs: {} }))

import { cleanNews, freshNews, lessonLink, MAX_SUMMARY, MAX_TITLE, type NewsItem } from '../marketNews'

const DAY = 86_400_000
const NOW = new Date(2026, 10, 16, 12).getTime()
const item = (id: string, daysAgo: number): NewsItem => ({ id, title: id, summary: 's', url: '', source: '', lesson: '', at: NOW - daysAgo * DAY })

describe('cleanNews', () => {
  const ok = { title: ' El dólar  bajó ', summary: 'Lo importado puede abaratarse.', url: 'https://www.banrep.gov.co/x', source: 'Banco de la República', lesson: 'inflacion' }

  it('limpia espacios y acepta un titular completo', () => {
    const r = cleanNews(ok)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.draft.title).toBe('El dólar bajó')
  })
  it('exige titular y resumen', () => {
    expect(cleanNews({ ...ok, title: '  ' }).ok).toBe(false)
    expect(cleanNews({ ...ok, summary: '' }).ok).toBe(false)
  })
  it('respeta los largos máximos', () => {
    expect(cleanNews({ ...ok, title: 'a'.repeat(MAX_TITLE + 1) }).ok).toBe(false)
    expect(cleanNews({ ...ok, summary: 'a'.repeat(MAX_SUMMARY + 1) }).ok).toBe(false)
  })
  it('el enlace es opcional pero solo https', () => {
    expect(cleanNews({ ...ok, url: '' }).ok).toBe(true)
    expect(cleanNews({ ...ok, url: 'http://sitio.com' }).ok).toBe(false)
    expect(cleanNews({ ...ok, url: 'javascript:alert(1)' }).ok).toBe(false)
    expect(cleanNews({ ...ok, url: 'no es un enlace' }).ok).toBe(false)
  })
  it('la lección debe existir', () => {
    expect(cleanNews({ ...ok, lesson: '' }).ok).toBe(true)
    expect(cleanNews({ ...ok, lesson: 'inventada' }).ok).toBe(false)
  })
})

describe('freshNews', () => {
  it('muestra solo las 2 más nuevas de los últimos 10 días', () => {
    const r = freshNews([item('vieja', 20), item('b', 3), item('a', 1), item('c', 5)], NOW)
    expect(r.map((n) => n.id)).toEqual(['a', 'b'])
  })
  it('ignora fechas del futuro lejano y lista vacía', () => {
    expect(freshNews([item('futuro', -3)], NOW)).toEqual([])
    expect(freshNews([], NOW)).toEqual([])
  })
})

describe('lessonLink', () => {
  it('lleva a la lección o a nada', () => {
    expect(lessonLink({ lesson: 'inflacion' })).toBe('/mas/logros?leccion=inflacion')
    expect(lessonLink({ lesson: '' })).toBeNull()
    expect(lessonLink({ lesson: 'inventada' })).toBeNull()
  })
})
