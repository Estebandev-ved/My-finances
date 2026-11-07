import { isAddress, getAddress } from 'ethers'
import { readFileSync } from 'fs'
import { join } from 'path'

export interface BadgeType {
  type: number
  slug: string
  name: string
  description: string
}

export const BADGE_TYPES: BadgeType[] = JSON.parse(readFileSync(join(__dirname, '..', 'badge-types.json'), 'utf8'))

export const typeOfSlug = (slug: string): number => {
  const t = BADGE_TYPES.find((b) => b.slug === slug.trim().toLowerCase())
  if (!t) throw new Error(`Insignia desconocida: "${slug}". Válidas: ${BADGE_TYPES.map((b) => b.slug).join(', ')}`)
  return t.type
}

export interface Row {
  to: string
  badgeType: number
  slug: string
}

/** Lee y valida el CSV. Lanza error con el número de línea si algo está mal. */
export function parseCsv(text: string): Row[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  if (!lines.length) throw new Error('El CSV está vacío')
  const first = lines[0].toLowerCase().replace(/\s/g, '')
  const body = first === 'direccion,insignia' || first === 'address,badge' ? lines.slice(1) : lines
  const seen = new Set<string>()
  return body.map((line, i) => {
    const [addr, slug] = line.split(',').map((s) => s.trim())
    if (!addr || !slug) throw new Error(`Línea ${i + 1}: se esperaba "direccion,insignia"`)
    if (!isAddress(addr)) throw new Error(`Línea ${i + 1}: dirección inválida (${addr})`)
    const to = getAddress(addr.toLowerCase())
    const badgeType = typeOfSlug(slug)
    const key = `${to}:${badgeType}`
    if (seen.has(key)) throw new Error(`Línea ${i + 1}: repetida (${to}, ${slug})`)
    seen.add(key)
    return { to, badgeType, slug }
  })
}

