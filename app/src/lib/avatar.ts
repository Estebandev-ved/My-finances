import { useSyncExternalStore } from 'react'

/** Profesión del avatar: define su ropa y accesorio de trabajo. */
export type Profession = 'sport' | 'mechanic' | 'seller' | 'farmer' | 'doctor' | 'engineer' | 'student' | 'delivery' | 'entrepreneur' | 'teacher' | 'chef' | 'artist' | 'tech' | 'casual'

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
  { id: 'sport', label: 'Deportista', hint: 'Camiseta de la Selección' },
  { id: 'mechanic', label: 'Mecánico/a', hint: 'Overol y gorra' },
  { id: 'seller', label: 'Tendero/a', hint: 'Delantal verde' },
  { id: 'farmer', label: 'Campesino/a', hint: 'Ruana y sombrero' },
  { id: 'casual', label: 'Otro', hint: 'Camiseta cómoda' },
]

export const SKINS = ['#f6d5b8', '#e8b98f', '#c98e5f', '#a8693f', '#7a4a2b', '#503019']
export const HAIR_COLORS = ['#1b1210', '#4a2c1a', '#8a5a2b', '#d9b25f', '#b5381f', '#8b8b94', '#ff6fa8', '#4aa8ff', '#8b5cf6', '#2dd4a0']
export const BACKGROUNDS = ['#ffd9de', '#d8f3ea', '#dbe7ff', '#fff1c9', '#e9dcff', '#ffe3c2', '#d3f0f7', '#f3f3f3']
export const HAIR_STYLES = ['Corto', 'Largo', 'Rizado', 'Moño', 'Rapado', 'Afro', 'Cola', 'Mohicano', 'Trenzas', 'Flequillo', 'Bob', 'Copete', 'Dos moños'] as const

/** Un ítem del clóset: gratis (precio 0) o se compra con monedas de Tití (solo dentro de la app, sin valor en plata real). */
export interface WardrobeItem {
  id: string
  label: string
  price: number
  /** Edición limitada: se puede comprar hasta esta fecha (AAAA-MM-DD, hora de Colombia). Quien ya lo compró lo conserva. */
  until?: string
}

/** ¿Se puede comprar ahora? (las ediciones limitadas se acaban) */
export const onSale = (it: WardrobeItem, now = Date.now()) => !it.until || now <= Date.parse(`${it.until}T23:59:59-05:00`)

export const HATS: WardrobeItem[] = [
  { id: 'none', label: 'El de tu oficio', price: 0 },
  { id: 'cap', label: 'Gorra', price: 0 },
  { id: 'snap', label: 'Gorra plana', price: 20 },
  { id: 'trucker', label: 'Gorra trucker', price: 25 },
  { id: 'band', label: 'Cinta', price: 15 },
  { id: 'bandana', label: 'Pañuelo', price: 15 },
  { id: 'beanie', label: 'Gorro de lana', price: 20 },
  { id: 'grad', label: 'Birrete', price: 40 },
  { id: 'cowboy', label: 'Sombrero vaquero', price: 50 },
  { id: 'moto', label: 'Casco de moto', price: 60 },
  { id: 'bucket', label: 'Gorro pescador', price: 30 },
  { id: 'beret', label: 'Boina', price: 25 },
  { id: 'straw', label: 'Sombrero de paja', price: 20 },
  { id: 'aguadeno', label: 'Sombrero aguadeño', price: 70 },
  { id: 'cyclist', label: 'Casco de ciclista', price: 45 },
  { id: 'santa', label: 'Gorro navideño', price: 20, until: '2027-01-06' },
  { id: 'vueltiao', label: 'Sombrero vueltiao', price: 80 },
  { id: 'top', label: 'Sombrero de copa', price: 90 },
  { id: 'crown', label: 'Corona', price: 150 },
]

export const ACCESSORIES = [
  { id: 'none', label: 'Ninguno', price: 0 },
  { id: 'glasses', label: 'Gafas', price: 0 },
  { id: 'sunglasses', label: 'Gafas de sol', price: 0 },
  { id: 'headphones', label: 'Audífonos', price: 0 },
  { id: 'airpods', label: 'AirPods', price: 25 },
  { id: 'hearts', label: 'Gafas de corazón', price: 30 },
  { id: 'round', label: 'Gafas redondas', price: 20 },
  { id: 'monocle', label: 'Monóculo', price: 40 },
  { id: 'gaming', label: 'Audífonos gamer', price: 45 },
  { id: 'catears', label: 'Audífonos de gato', price: 60 },
  { id: 'vr', label: 'Visor VR', price: 80 },
  { id: 'reyban', label: 'Gafas Rey-Bán', price: 60 },
  { id: 'okeli', label: 'Gafas Okeli', price: 70 },
  { id: 'cartiel', label: 'Gafas Cartiel', price: 120 },
] as const

/** Ropa (encima del oficio). Casi toda es ancha, estilo oversize. */
export const TOPS: WardrobeItem[] = [
  { id: 'none', label: 'La de tu oficio', price: 0 },
  { id: 'tee', label: 'Camiseta ancha', price: 0 },
  { id: 'tank', label: 'Camiseta sin mangas', price: 10 },
  { id: 'jerseyco', label: 'Camiseta de la Selección', price: 25 },
  { id: 'vest', label: 'Chaleco de lana', price: 30 },
  { id: 'overall', label: 'Overol', price: 35 },
  { id: 'raincoat', label: 'Impermeable', price: 25 },
  { id: 'leather', label: 'Chaqueta de cuero', price: 85 },
  { id: 'teestripe', label: 'Camiseta rayada', price: 10 },
  { id: 'teeprint', label: 'Camiseta estampada', price: 15 },
  { id: 'polo', label: 'Polo', price: 20 },
  { id: 'flannel', label: 'Camisa a cuadros', price: 25 },
  { id: 'sweat', label: 'Buzo ancho', price: 30 },
  { id: 'hoodie', label: 'Hoodie oversize', price: 40 },
  { id: 'guayabera', label: 'Guayabera', price: 40 },
  { id: 'ruana', label: 'Ruana', price: 45 },
  { id: 'jean', label: 'Chaqueta de jean', price: 50 },
  { id: 'bomber', label: 'Bomber', price: 60 },
  { id: 'varsity', label: 'Chaqueta varsity', price: 70 },
  { id: 'puffer', label: 'Chaleco puffer', price: 80 },
  { id: 'blazer', label: 'Blazer ancho', price: 90 },
]

export const TOP_COLORS = ['#e5253b', '#3f51c9', '#2dd4a0', '#f5b82e', '#1d1d22', '#f4f6f8', '#8b5cf6', '#ff8a1f', '#6b7280']

/**
 * Marcas de mentiritas (parodias). Los nombres son un chiste y los logos son dibujos propios: no imitan ningún logo real
 * ni están afiliadas a ninguna marca. PENDIENTE: revisión legal antes de publicar.
 */
export const LOGOS: WardrobeItem[] = [
  { id: 'none', label: 'Sin marca', price: 0 },
  { id: 'nayki', label: 'Nayki', price: 25 },
  { id: 'starbuk', label: 'Starbuk Café', price: 25 },
  { id: 'mcarepa', label: 'McArepa', price: 25 },
  { id: 'adidos', label: 'Adidós', price: 35 },
  { id: 'tomy', label: 'Tomy Jilfinger', price: 40 },
  { id: 'suprema', label: 'Suprema Calle', price: 45, until: '2027-01-06' },
  { id: 'balensiaga', label: 'Balensiaga', price: 70, until: '2027-01-06' },
  { id: 'guchi', label: 'Guchi', price: 60, until: '2027-01-06' },
]

/** Fondos con patrón de marca. */
export const PATTERNS: WardrobeItem[] = [
  { id: 'none', label: 'Liso', price: 0 },
  { id: 'stars', label: 'Estrellitas', price: 20 },
  { id: 'dots', label: 'Lunares', price: 15 },
  { id: 'stripes', label: 'Rayas', price: 15 },
  { id: 'flowers', label: 'Flores', price: 20 },
  { id: 'mountains', label: 'Montañas', price: 25 },
  { id: 'chevron', label: 'Flechas Nayki', price: 30 },
  { id: 'arepas', label: 'Arepitas', price: 30 },
  { id: 'monogram', label: 'Monograma Guchi', price: 50, until: '2027-01-06' },
]

/** Joyas (aretes y argollas). El oro y los diamantes son de mentiritas, claro. */
export const JEWELS: WardrobeItem[] = [
  { id: 'none', label: 'Nada', price: 0 },
  { id: 'studs', label: 'Aretes de oro', price: 20 },
  { id: 'pearl', label: 'Aretes de perla', price: 35 },
  { id: 'emerald', label: 'Aretes de esmeralda', price: 70 },
  { id: 'hoops', label: 'Argollas de oro', price: 60 },
  { id: 'diamond', label: 'Aretes de diamante', price: 90 },
]

/** Relojes de lujo de mentiritas: nombres de chiste, dibujos propios. PENDIENTE: revisión legal antes de publicar. */
export const WATCHES: WardrobeItem[] = [
  { id: 'none', label: 'Sin reloj', price: 0 },
  { id: 'kasio', label: 'Kasio digital', price: 30 },
  { id: 'smart', label: 'Smartwatch', price: 50 },
  { id: 'rolax', label: 'Rolax', price: 150 },
  { id: 'audemar', label: 'Audemar Pigüet', price: 180 },
  { id: 'patok', label: 'Patok Felipe', price: 220, until: '2027-01-06' },
]

export const FACES: WardrobeItem[] = [
  { id: 'none', label: 'Nada', price: 0 },
  { id: 'freckles', label: 'Pecas', price: 0 },
  { id: 'mask', label: 'Tapabocas', price: 10 },
  { id: 'mustache', label: 'Bigote', price: 20 },
  { id: 'flag', label: 'Pintura hincha', price: 20 },
  { id: 'beard', label: 'Barba', price: 25 },
  { id: 'goatee', label: 'Candado', price: 20 },
  { id: 'bandaid', label: 'Curita', price: 5 },
  { id: 'lipstick', label: 'Labial rojo', price: 10 },
  { id: 'glitter', label: 'Brillantina', price: 15 },
  { id: 'nosering', label: 'Piercing', price: 15 },
]

export const NECKS: WardrobeItem[] = [
  { id: 'none', label: 'Nada', price: 0 },
  { id: 'lanyard', label: 'Carnet', price: 10 },
  { id: 'bowtie', label: 'Moño', price: 20 },
  { id: 'tie', label: 'Corbata', price: 25 },
  { id: 'kerchief', label: 'Pañuelo al cuello', price: 15 },
  { id: 'silver', label: 'Cadena de plata', price: 40 },
  { id: 'carriel', label: 'Carriel antioqueño', price: 50 },
  { id: 'pearls', label: 'Collar de perlas', price: 60 },
  { id: 'scarf', label: 'Bufanda', price: 25 },
  { id: 'lei', label: 'Collar de flores', price: 30 },
  { id: 'chain', label: 'Cadena de oro', price: 120 },
]

/** Precios de lo que no es lista de ítems: estilos de pelo y colores de fantasía. */
const HAIR_STYLE_PRICE = [0, 0, 0, 0, 0, 0, 0, 20, 20, 10, 10, 15, 10]
const HAIR_COLOR_PRICE = [0, 0, 0, 0, 0, 0, 30, 30, 30, 30]

export type Accessory = (typeof ACCESSORIES)[number]['id']

export interface AvatarConfig {
  skin: number
  hair: number
  hairColor: number
  profession: Profession
  accessory: Accessory
  bg: number
  hat: string
  face: string
  neck: string
  top: string
  topColor: number
  logo: string
  pattern: string
  jewel: string
  watch: string
}

export const DEFAULT_AVATAR: AvatarConfig = { skin: 1, hair: 0, hairColor: 1, profession: 'casual', accessory: 'none', bg: 0, hat: 'none', face: 'none', neck: 'none', top: 'none', topColor: 1, logo: 'none', pattern: 'none', jewel: 'none', watch: 'none' }

const pick = (list: { id: string }[], v: unknown) => (list.some((x) => x.id === v) ? (v as string) : 'none')

/** Todo lo de pago que lleva puesta esta configuración: clave "ranura:id", nombre y precio. */
export function paidItems(cfg: AvatarConfig): { key: string; label: string; price: number }[] {
  const out: { key: string; label: string; price: number }[] = []
  const add = (slot: string, id: string, label: string, price: number) => price > 0 && out.push({ key: `${slot}:${id}`, label, price })
  const hat = HATS.find((x) => x.id === cfg.hat)
  if (hat) add('hat', hat.id, hat.label, hat.price)
  const acc = ACCESSORIES.find((x) => x.id === cfg.accessory)
  if (acc) add('accessory', acc.id, acc.label, acc.price)
  const face = FACES.find((x) => x.id === cfg.face)
  if (face) add('face', face.id, face.label, face.price)
  const top = TOPS.find((x) => x.id === cfg.top)
  if (top) add('top', top.id, top.label, top.price)
  const logo = LOGOS.find((x) => x.id === cfg.logo)
  if (logo) add('logo', logo.id, logo.label, logo.price)
  const pattern = PATTERNS.find((x) => x.id === cfg.pattern)
  if (pattern) add('pattern', pattern.id, `Fondo ${pattern.label.toLowerCase()}`, pattern.price)
  const jewel = JEWELS.find((x) => x.id === cfg.jewel)
  if (jewel) add('jewel', jewel.id, jewel.label, jewel.price)
  const watch = WATCHES.find((x) => x.id === cfg.watch)
  if (watch) add('watch', watch.id, watch.label, watch.price)
  const neck = NECKS.find((x) => x.id === cfg.neck)
  if (neck) add('neck', neck.id, neck.label, neck.price)
  add('hair', String(cfg.hair), `Pelo ${HAIR_STYLES[cfg.hair]?.toLowerCase()}`, HAIR_STYLE_PRICE[cfg.hair] ?? 0)
  add('hairColor', String(cfg.hairColor), 'Color de pelo de fantasía', HAIR_COLOR_PRICE[cfg.hairColor] ?? 0)
  return out
}

/** Precio suelto de un estilo de pelo o color (para mostrarlo en el editor). */
export const hairStylePrice = (i: number) => HAIR_STYLE_PRICE[i] ?? 0
export const hairColorPrice = (i: number) => HAIR_COLOR_PRICE[i] ?? 0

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
    hat: pick(HATS, p.hat),
    face: pick(FACES, p.face),
    neck: pick(NECKS, p.neck),
    top: pick(TOPS, p.top),
    topColor: inRange(p.topColor, TOP_COLORS.length, DEFAULT_AVATAR.topColor),
    logo: pick(LOGOS, p.logo),
    jewel: pick(JEWELS, p.jewel ?? ((p.accessory as string) === 'earrings' ? 'studs' : 'none')),
    watch: pick(WATCHES, p.watch),
    pattern: pick(PATTERNS, p.pattern),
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
