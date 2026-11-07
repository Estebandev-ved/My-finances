import { useSyncExternalStore } from 'react'

/** Profesión del avatar: define su ropa y accesorio de trabajo. */
export type Profession = 'doctor' | 'engineer' | 'student' | 'delivery' | 'entrepreneur' | 'teacher' | 'chef' | 'artist' | 'tech' | 'casual'

export const PROFESSIONS: { id: Profession; label: string; hint: string }[] = [
  { id: 'doctor', label: 'Médico/a', hint: 'Bata y estetoscopio' },
  { id: 'engineer', label: 'Ingeniero/a', hint: 'Casco y chaleco' },
  { id: 'student', label: 'Estudiante', hint: 'Buzo y morral' },
  { id: 'delivery', label: 'Domiciliario/a', hint: 'Gorra y chaqueta naranja' },
  { id: 'entrepreneur', label: 'Emprendedor/a', hint: 'Blazer y corbata' },
  { id: 'teacher', label: 'Profe', hint: 'Cárdigan y gafas' },
  { id: 'chef', label: 'Cocinero/a', hint: 'Gorro y delantal' },
  { id: 'artist', label: 'Artista', hint: 'Boina y pintura' },
  { id: 'tech', label: 'Tech / Dev', hint: 'Hoodie y audífonos' },
  { id: 'casual', label: 'Otro', hint: 'Camiseta cómoda' },
]

export const SKINS = ['#f6d5b8', '#e8b98f', '#c98e5f', '#a8693f', '#7a4a2b', '#503019']
export const HAIR_COLORS = ['#1b1210', '#4a2c1a', '#8a5a2b', '#d9b25f', '#b5381f', '#8b8b94']
export const BACKGROUNDS = ['#ffd9de', '#d8f3ea', '#dbe7ff', '#fff1c9', '#e9dcff']
export const HAIR_STYLES = ['Corto', 'Largo', 'Rizado', 'Moño', 'Rapado'] as const
export const ACCESSORIES = [
  { id: 'none', label: 'Ninguno' },
  { id: 'glasses', label: 'Gafas' },
  { id: 'sunglasses', label: 'Gafas de sol' },
  { id: 'headphones', label: 'Audífonos' },
] as const

export type Accessory = (typeof ACCESSORIES)[number]['id']

export interface AvatarConfig {
  skin: number
  hair: number
  hairColor: number
  profession: Profession
  accessory: Accessory
  bg: number
}

export const DEFAULT_AVATAR: AvatarConfig = { skin: 1, hair: 0, hairColor: 1, profession: 'casual', accessory: 'none', bg: 0 }

interface Stored {
  /** La persona ya creó su avatar */
  chosen: boolean
  cfg: AvatarConfig
}

/** Aviso para que la sincronización suba el cambio (los ajustes no pasan por la base de datos). */
export const PREFS_EVENT = 'myfinance:prefs'

const KEY = 'myfinance:avatar'

const inRange = (n: unknown, max: number, fallback: number) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < max ? n : fallback)

/** Acepta solo valores válidos: lo que llegue de la nube o de un archivo no puede romper el dibujo. */
function clean(raw: unknown): AvatarConfig {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<AvatarConfig>
  return {
    skin: inRange(p.skin, SKINS.length, DEFAULT_AVATAR.skin),
    hair: inRange(p.hair, HAIR_STYLES.length, DEFAULT_AVATAR.hair),
    hairColor: inRange(p.hairColor, HAIR_COLORS.length, DEFAULT_AVATAR.hairColor),
    profession: PROFESSIONS.some((x) => x.id === p.profession) ? (p.profession as Profession) : DEFAULT_AVATAR.profession,
    accessory: ACCESSORIES.some((x) => x.id === p.accessory) ? (p.accessory as Accessory) : DEFAULT_AVATAR.accessory,
    bg: inRange(p.bg, BACKGROUNDS.length, DEFAULT_AVATAR.bg),
  }
}

function read(): Stored {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Stored>
      return { chosen: !!p.chosen, cfg: clean(p.cfg) }
    }
  } catch {
    /* sin almacenamiento */
  }
  return { chosen: false, cfg: DEFAULT_AVATAR }
}

let state = read()
const listeners = new Set<() => void>()

function write(next: Stored) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
  window.dispatchEvent(new Event(PREFS_EVENT))
}

export const saveAvatar = (cfg: AvatarConfig) => write({ chosen: true, cfg: clean(cfg) })
export const readAvatar = () => state

/** Para el respaldo en la nube: el avatar viaja con los datos de la persona. */
export const exportAvatar = (): Stored => state
export function importAvatar(s: unknown) {
  if (s && typeof s === 'object' && 'cfg' in s) write({ chosen: !!(s as Partial<Stored>).chosen, cfg: clean((s as Partial<Stored>).cfg) })
}

export function useAvatar() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => state,
  )
}
