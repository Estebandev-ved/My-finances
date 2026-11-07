import type { ReactNode } from 'react'
import { ACCESSORIES, BACKGROUNDS, DEFAULT_AVATAR, HAIR_COLORS, SKINS, type Accessory, type AvatarConfig, type Profession } from '../lib/avatar'

export type Mood = 'happy' | 'ok' | 'worried'

/** El ánimo del avatar sigue la salud de la plata: ahorrar lo pone feliz, endeudarse lo estresa. */
export const moodFromScore = (score: number): Mood => (score >= 60 ? 'happy' : score >= 35 ? 'ok' : 'worried')

const BODY = 'M14 120 C16 94 38 88 60 88 C82 88 104 94 106 120 Z'

interface Outfit {
  color: string
  front: ReactNode
  /** Sombrero o gorra (se dibuja sobre el pelo) */
  hat?: ReactNode
  /** Accesorio que la profesión trae por defecto si la persona no eligió uno */
  defaultAccessory?: Accessory
}

const OUTFITS: Record<Profession, Outfit> = {
  doctor: {
    color: '#f4f6f8',
    front: (
      <>
        <path d="M48 89 L60 108 L72 89 Z" fill="#2bb3a3" />
        <path d="M48 89 L56 114 M72 89 L64 114" stroke="#cfd6dc" strokeWidth="1.5" fill="none" />
        <path d="M46 90 C42 108 56 114 60 108 M74 90 C78 108 64 114 60 108" stroke="#4a4f57" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="60" cy="110" r="3.5" fill="#9aa3ad" stroke="#4a4f57" strokeWidth="1" />
      </>
    ),
  },
  engineer: {
    color: '#ff8a1f',
    front: <path d="M24 108 L96 108 M46 92 L44 120 M74 92 L76 120" stroke="#f5f5f5" strokeWidth="4" fill="none" />,
    hat: (
      <>
        <path d="M35 45 C35 20 85 20 85 45 Z" fill="#ffd21f" stroke="#d9a800" strokeWidth="1.5" />
        <rect x="31" y="43" width="58" height="6" rx="3" fill="#f2b800" />
        <rect x="56" y="22" width="8" height="22" fill="#f2b800" opacity="0.6" />
      </>
    ),
  },
  student: {
    color: '#6b7280',
    front: (
      <>
        <ellipse cx="60" cy="90" rx="16" ry="6" fill="#565b66" />
        <path d="M38 94 L33 120 M82 94 L87 120" stroke="#22252b" strokeWidth="5" fill="none" />
        <path d="M54 95 L54 108 M66 95 L66 108" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  delivery: {
    color: '#ff6a00',
    front: (
      <>
        <path d="M60 90 L60 120" stroke="#222" strokeWidth="1.5" />
        <path d="M30 94 L98 120" stroke="#1d1d22" strokeWidth="6" />
      </>
    ),
    hat: (
      <>
        <path d="M37 46 C36 22 84 22 83 46 Z" fill="#ff6a00" />
        <path d="M32 46 L88 46 L92 51 L28 51 Z" fill="#d95500" />
        <circle cx="60" cy="35" r="5" fill="#fff" opacity="0.9" />
      </>
    ),
  },
  entrepreneur: {
    color: '#26303f',
    front: (
      <>
        <path d="M50 89 L60 106 L70 89 Z" fill="#fff" />
        <path d="M57 93 L63 93 L65 111 L60 117 L55 111 Z" fill="#e5253b" />
        <path d="M50 89 L55 112 M70 89 L65 112" stroke="#3a4558" strokeWidth="2" fill="none" />
      </>
    ),
  },
  teacher: {
    color: '#4f8f6b',
    front: (
      <>
        <path d="M50 89 L60 104 L70 89 Z" fill="#f1ece1" />
        <circle cx="60" cy="108" r="1.8" fill="#2d5a41" />
        <circle cx="60" cy="116" r="1.8" fill="#2d5a41" />
      </>
    ),
    defaultAccessory: 'glasses',
  },
  chef: {
    color: '#fafafa',
    front: (
      <>
        <path d="M50 89 L70 89 L60 99 Z" fill="#e5253b" />
        <circle cx="52" cy="106" r="1.8" fill="#b5bcc4" />
        <circle cx="52" cy="115" r="1.8" fill="#b5bcc4" />
        <circle cx="68" cy="106" r="1.8" fill="#b5bcc4" />
        <circle cx="68" cy="115" r="1.8" fill="#b5bcc4" />
      </>
    ),
    hat: (
      <>
        <circle cx="46" cy="26" r="11" fill="#fff" stroke="#e3e6ea" />
        <circle cx="74" cy="26" r="11" fill="#fff" stroke="#e3e6ea" />
        <circle cx="60" cy="19" r="12" fill="#fff" stroke="#e3e6ea" />
        <rect x="42" y="30" width="36" height="14" rx="2" fill="#fff" stroke="#e3e6ea" />
      </>
    ),
  },
  artist: {
    color: '#3b3f8f',
    front: (
      <>
        <circle cx="44" cy="104" r="3" fill="#ffcc33" />
        <circle cx="72" cy="100" r="3" fill="#2dd4a0" />
        <circle cx="80" cy="112" r="2.5" fill="#ff5468" />
        <circle cx="52" cy="115" r="2" fill="#fff" />
      </>
    ),
    hat: (
      <>
        <path d="M33 44 C30 22 90 18 88 40 C72 46 48 48 33 44 Z" fill="#c1272d" />
        <circle cx="62" cy="21" r="3" fill="#c1272d" />
      </>
    ),
  },
  tech: {
    color: '#7c4dff',
    front: (
      <>
        <ellipse cx="60" cy="90" rx="16" ry="6" fill="#6339e0" />
        <path d="M54 95 L54 108 M66 95 L66 108" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </>
    ),
    defaultAccessory: 'headphones',
  },
  casual: {
    color: '#e5253b',
    front: <path d="M48 89 C52 98 68 98 72 89" stroke="#b01c2e" strokeWidth="3" fill="none" strokeLinecap="round" />,
  },
}

function HairBack({ style, color }: { style: number; color: string }) {
  if (style === 1) return <path d="M34 52 C28 20 92 20 86 52 L91 98 L29 98 Z" fill={color} />
  if (style === 2)
    return (
      <>
        <circle cx="60" cy="38" r="31" fill={color} />
        <circle cx="34" cy="48" r="11" fill={color} />
        <circle cx="86" cy="48" r="11" fill={color} />
      </>
    )
  if (style === 3) return <circle cx="60" cy="18" r="10" fill={color} />
  return null
}

function HairFront({ style, color }: { style: number; color: string }) {
  if (style === 4 || style === 2) return null
  if (style === 1) return <path d="M36 50 C38 28 50 24 60 24 C72 24 84 30 84 50 C76 39 66 36 60 36 C52 36 42 39 36 50 Z" fill={color} />
  return <path d="M36 50 C34 26 48 20 60 20 C74 20 86 28 84 50 C80 40 74 36 60 36 C46 36 40 40 36 50 Z" fill={color} />
}

function Accessories({ kind }: { kind: Accessory }) {
  if (kind === 'glasses')
    return (
      <g fill="none" stroke="#2b2b30" strokeWidth="2">
        <circle cx="50" cy="57" r="7.5" />
        <circle cx="70" cy="57" r="7.5" />
        <path d="M57.5 57 L62.5 57" />
      </g>
    )
  if (kind === 'sunglasses')
    return (
      <g fill="#111">
        <rect x="41" y="51" width="16" height="11" rx="4" />
        <rect x="63" y="51" width="16" height="11" rx="4" />
        <rect x="57" y="55" width="6" height="2" />
      </g>
    )
  if (kind === 'headphones')
    return (
      <>
        <path d="M33 56 C32 22 88 22 87 56" stroke="#222" strokeWidth="4" fill="none" />
        <rect x="28" y="50" width="9" height="16" rx="4" fill="#222" />
        <rect x="83" y="50" width="9" height="16" rx="4" fill="#222" />
      </>
    )
  return null
}

const star = (x: number, y: number, s: number) => `M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3} Z`

/** Adornos que se desbloquean al subir de nivel: el avatar "crece" con la persona. */
function LevelDeco({ level }: { level: number }) {
  return (
    <>
      {level >= 3 && (
        <>
          <path d={star(14, 22, 5)} fill="#ffc533" />
          <path d={star(104, 40, 4)} fill="#ffc533" />
        </>
      )}
      {level >= 5 && (
        <>
          <circle cx="16" cy="100" r="6" fill="#ffc533" stroke="#d9962a" strokeWidth="1.5" />
          <circle cx="104" cy="104" r="5" fill="#ffc533" stroke="#d9962a" strokeWidth="1.5" />
        </>
      )}
      {level >= 8 && <path d={star(100, 16, 9)} fill="#ff5468" stroke="#fff" strokeWidth="1.5" />}
    </>
  )
}

interface Props {
  config?: AvatarConfig
  size?: number
  mood?: Mood
  level?: number
  className?: string
  /** Parpadea y respira (solo donde el avatar es protagonista) */
  animate?: boolean
}

/** Busto del avatar de la persona. Todo es dibujo SVG propio: sin imágenes ni librerías. */
export function UserAvatar({ config = DEFAULT_AVATAR, size = 48, mood = 'happy', level = 1, className = '', animate = false }: Props) {
  const outfit = OUTFITS[config.profession]
  const skin = SKINS[config.skin]
  const hair = HAIR_COLORS[config.hairColor]
  const accessory = config.accessory !== 'none' ? config.accessory : (outfit.defaultAccessory ?? 'none')
  const label = ACCESSORIES.find((a) => a.id === accessory)?.label

  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`Avatar${label ? ` con ${label.toLowerCase()}` : ''}`} className={`block shrink-0 overflow-hidden rounded-full border-2 border-line ${className}`} style={{ background: BACKGROUNDS[config.bg] }}>
      <LevelDeco level={level} />
      <g className={animate ? 'av-breathe' : undefined}>
      <HairBack style={config.hair} color={hair} />
      <path d={BODY} fill={outfit.color} />
      {outfit.front}
      <rect x="52" y="76" width="16" height="16" fill={skin} />
      <ellipse cx="60" cy="87" rx="14" ry="5" fill="#000" opacity="0.14" />
      <circle cx="36" cy="58" r="4.5" fill={skin} />
      <circle cx="84" cy="58" r="4.5" fill={skin} />
      <ellipse cx="60" cy="56" rx="24" ry="27" fill={skin} />
      <HairFront style={config.hair} color={hair} />
      {accessory !== 'sunglasses' && (
        <g className={animate ? 'av-blink' : undefined}>
          <circle cx="50" cy="57" r="2.8" fill="#2a1a14" />
          <circle cx="70" cy="57" r="2.8" fill="#2a1a14" />
        </g>
      )}
      <g stroke="#2a1a14" strokeWidth="2" fill="none" strokeLinecap="round">
        {mood === 'worried' ? <path d="M44 51 L55 48 M65 48 L76 51" /> : <path d="M45 50 Q50 47 55 50 M65 50 Q70 47 75 50" />}
        {mood === 'happy' && <path d="M50 68 Q60 78 70 68" />}
        {mood === 'ok' && <path d="M52 70 Q60 74 68 70" />}
        {mood === 'worried' && <path d="M52 72 Q60 66 68 72" />}
      </g>
      {mood === 'happy' && (
        <>
          <circle cx="43" cy="65" r="4" fill="#ff7a8a" opacity="0.35" />
          <circle cx="77" cy="65" r="4" fill="#ff7a8a" opacity="0.35" />
        </>
      )}
      {outfit.hat}
      <Accessories kind={accessory} />
      </g>
    </svg>
  )
}
