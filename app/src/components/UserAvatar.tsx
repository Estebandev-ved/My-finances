import type { ReactNode } from 'react'
import { ACCESSORIES, BACKGROUNDS, TOP_COLORS, DEFAULT_AVATAR, HAIR_COLORS, SKINS, type Accessory, type AvatarConfig, type Profession } from '../lib/avatar'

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
  sport: {
    color: '#f5c518',
    front: (
      <>
        <path d="M50 89 C54 97 66 97 70 89" stroke="#3f51c9" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M24 106 L96 106" stroke="#3f51c9" strokeWidth="5" />
        <path d="M24 114 L96 114" stroke="#e5253b" strokeWidth="5" />
      </>
    ),
  },
  mechanic: {
    color: '#2f5fb3',
    front: (
      <>
        <path d="M44 92 L44 120 M76 92 L76 120" stroke="#244a8c" strokeWidth="6" fill="none" />
        <rect x="50" y="102" width="20" height="12" rx="2" fill="#244a8c" />
        <circle cx="44" cy="96" r="2" fill="#ffd21f" />
        <circle cx="76" cy="96" r="2" fill="#ffd21f" />
      </>
    ),
    hat: (
      <>
        <path d="M37 46 C36 24 84 24 83 46 Z" fill="#c1272d" />
        <path d="M32 46 L88 46 L92 51 L28 51 Z" fill="#8f1d22" />
      </>
    ),
  },
  seller: {
    color: '#f1ece1',
    front: (
      <>
        <path d="M46 90 L44 120 L76 120 L74 90 Z" fill="#3a9b5c" />
        <rect x="52" y="104" width="16" height="10" rx="2" fill="#2d7a48" />
        <path d="M46 90 L54 90 M66 90 L74 90" stroke="#2d7a48" strokeWidth="3" />
      </>
    ),
  },
  farmer: {
    color: '#9a6a3a',
    front: (
      <>
        <path d="M30 100 L90 100 M28 110 L92 110" stroke="#e5d3a8" strokeWidth="4" />
        <path d="M60 89 L60 120" stroke="#6e4a26" strokeWidth="2" />
      </>
    ),
    hat: (
      <>
        <ellipse cx="60" cy="40" rx="42" ry="8" fill="#e9d9a6" stroke="#b9a366" />
        <path d="M42 40 C42 20 78 20 78 40 Z" fill="#e9d9a6" stroke="#b9a366" />
        <rect x="42" y="33" width="36" height="5" fill="#3a2412" />
      </>
    ),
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
  if (style === 10) return <path d="M33 52 C28 22 92 22 87 52 L88 78 Q60 88 32 78 Z" fill={color} />
  if (style === 12)
    return (
      <>
        <circle cx="36" cy="24" r="10" fill={color} />
        <circle cx="84" cy="24" r="10" fill={color} />
      </>
    )
  if (style === 5) return <circle cx="60" cy="34" r="37" fill={color} />
  if (style === 6) return <path d="M82 36 Q112 34 106 76 Q100 58 84 52 Z" fill={color} />
  if (style === 8)
    return (
      <>
        {[34, 86].map((x) => (
          <g key={x}>
            <rect x={x - 5} y="46" width="10" height="56" rx="5" fill={color} />
            {[58, 72, 86].map((y) => (
              <path key={y} d={`M${x - 5} ${y} L${x + 5} ${y + 4}`} stroke="#00000033" strokeWidth="2" />
            ))}
          </g>
        ))}
      </>
    )
  return null
}

function HairFront({ style, color }: { style: number; color: string }) {
  if (style === 4 || style === 2 || style === 5) return null
  if (style === 11) return <path d="M34 52 C26 12 74 2 90 30 C88 40 85 44 85 52 C80 40 74 33 60 33 C46 33 40 40 34 52 Z" fill={color} />
  if (style === 7) return <path d="M52 40 Q56 6 60 6 Q64 6 68 40 Q60 30 52 40 Z" fill={color} />
  if (style === 9) return <path d="M35 50 C33 22 87 22 85 50 L85 43 Q60 36 35 43 Z" fill={color} />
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
  if (kind === 'reyban')
    return (
      <g stroke="#f5b82e" strokeWidth="1.6" fill="#1d1d22" fillOpacity="0.78">
        <path d="M40 52 Q50 50 58 53 Q58 67 49 67 Q40 65 40 52 Z" />
        <path d="M80 52 Q70 50 62 53 Q62 67 71 67 Q80 65 80 52 Z" />
        <path d="M58 53 Q60 51 62 53" fill="none" />
        <path d="M58.5 55.5 L61.5 55.5" fill="none" />
      </g>
    )
  if (kind === 'okeli')
    return (
      <g>
        <path d="M37 52 Q60 45 83 52 Q85 63 77 65 Q69 65 63 59 Q60 57.5 57 59 Q51 65 43 65 Q35 63 37 52 Z" fill="#ff8a1f" fillOpacity="0.88" stroke="#1d1d22" strokeWidth="2" strokeLinejoin="round" />
        <path d="M41 54 Q47 52 53 54" stroke="#fff" strokeWidth="1.3" fill="none" opacity="0.7" strokeLinecap="round" />
        <circle cx="60" cy="49.5" r="1.4" fill="#1d1d22" />
      </g>
    )
  if (kind === 'cartiel')
    return (
      <g fill="#fff" fillOpacity="0.16" stroke="#f5b82e" strokeWidth="1.5">
        <circle cx="50" cy="57" r="8.5" />
        <circle cx="70" cy="57" r="8.5" />
        <path d="M58.5 56 Q60 54.5 61.5 56" fill="none" />
        <path d="M41.5 56 L36 54 M78.5 56 L84 54" fill="none" />
        <circle cx="50" cy="48" r="1.3" fill="#bfe9ff" stroke="#7ccfff" strokeWidth="0.6" />
      </g>
    )
  if (kind === 'round')
    return (
      <g fill="none" stroke="#1d1d22" strokeWidth="1.8">
        <circle cx="50" cy="57" r="8.5" />
        <circle cx="70" cy="57" r="8.5" />
        <path d="M58.5 56 Q60 54.5 61.5 56 M41.5 56 L36 54 M78.5 56 L84 54" />
      </g>
    )
  if (kind === 'monocle')
    return (
      <g fill="none" stroke="#f5b82e" strokeWidth="1.5">
        <circle cx="70" cy="57" r="8.5" fill="#fff" fillOpacity="0.16" />
        <path d="M77 63 Q86 70 82 84" strokeDasharray="1.6 1.4" />
      </g>
    )
  if (kind === 'vr')
    return (
      <g>
        <path d="M38 58 L32 58 M82 58 L88 58" stroke="#2c2f4d" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="37" y="49" width="46" height="19" rx="6" fill="#1d1d22" />
        <rect x="40" y="52" width="40" height="13" rx="4" fill="#2c2f4d" />
        <circle cx="50" cy="58" r="3.4" fill="#7ccfff" opacity="0.9" />
        <circle cx="70" cy="58" r="3.4" fill="#7ccfff" opacity="0.9" />
      </g>
    )
  if (kind === 'gaming')
    return (
      <>
        <path d="M33 56 C32 22 88 22 87 56" stroke="#1d1d22" strokeWidth="4" fill="none" />
        <rect x="28" y="49" width="9" height="17" rx="4" fill="#3f51c9" />
        <rect x="83" y="49" width="9" height="17" rx="4" fill="#3f51c9" />
        <path d="M33 66 Q34 80 52 78" stroke="#1d1d22" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="53" cy="78" r="3" fill="#e5253b" />
      </>
    )
  if (kind === 'catears')
    return (
      <>
        <path d="M33 56 C32 22 88 22 87 56" stroke="#1d1d22" strokeWidth="4" fill="none" />
        <path d="M33 34 L37 17 L48 27 Z M87 34 L83 17 L72 27 Z" fill="#ff8fa3" stroke="#1d1d22" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="28" y="49" width="9" height="17" rx="4" fill="#ff8fa3" />
        <rect x="83" y="49" width="9" height="17" rx="4" fill="#ff8fa3" />
      </>
    )
  if (kind === 'airpods')
    return (
      <g fill="#fff" stroke="#c8ccd4" strokeWidth="0.8">
        <circle cx="36" cy="64" r="2.8" />
        <rect x="34.6" y="64" width="2.8" height="9" rx="1.4" />
        <circle cx="84" cy="64" r="2.8" />
        <rect x="82.6" y="64" width="2.8" height="9" rx="1.4" />
      </g>
    )
  if (kind === 'hearts')
    return (
      <g fill="#ff5468" stroke="#b01c2e" strokeWidth="1.2">
        <path d="M50 66 C42 60 42 52 47 52 C49 52 50 54 50 55 C50 54 51 52 53 52 C58 52 58 60 50 66 Z" />
        <path d="M70 66 C62 60 62 52 67 52 C69 52 70 54 70 55 C70 54 71 52 73 52 C78 52 78 60 70 66 Z" />
      </g>
    )
  return null
}



/** Aclara (amt > 0) u oscurece (amt < 0) un color hex. */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))))
  const r = ch((n >> 16) & 255)
  const g = ch((n >> 8) & 255)
  const b = ch(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

/** Cuerpo ancho (hombros caídos): la base de la ropa oversize. */
const WIDE = 'M2 120 C4 94 30 87 60 87 C90 87 116 94 118 120 Z'

const SEAMS = (d: string) => (
  <>
    <path d="M24 98 Q19 110 15 120" stroke={d} strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M96 98 Q101 110 105 120" stroke={d} strokeWidth="2" fill="none" strokeLinecap="round" />
  </>
)

/** Prendas de arriba. `c` es el color elegido; el resto se deriva de él. */
function TopItem({ id, c, skin = '#e8b98f' }: { id: string; c: string; skin?: string }) {
  const d = shade(c, -0.25)
  const l = shade(c, 0.3)
  switch (id) {
    case 'tee':
    case 'teestripe':
    case 'teeprint':
      return (
        <>
          <path d={WIDE} fill={c} />
          {SEAMS(d)}
          <path d="M46 88 Q60 100 74 88" stroke={d} strokeWidth="4" fill="none" strokeLinecap="round" />
          {id === 'teestripe' && <path d="M10 102 L110 102 M8 110 L112 110 M6 118 L114 118" stroke={d} strokeWidth="3" opacity="0.7" />}
          {id === 'teeprint' && (
            <>
              <circle cx="60" cy="109" r="9" fill="#f5b82e" stroke="#c88f0f" strokeWidth="1.5" />
              <path d="M62 104 Q57 103 57 107 Q57 110 60 110 Q63 110 63 113 Q63 116 58 115 M60 102 L60 117" stroke="#c88f0f" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            </>
          )}
        </>
      )
    case 'polo':
      return (
        <>
          <path d={WIDE} fill={c} />
          {SEAMS(d)}
          <path d="M46 88 L56 99 L60 92 L64 99 L74 88 L72 93 L64 103 L60 97 L56 103 L48 93 Z" fill={l} />
          <path d="M60 97 L60 110" stroke={d} strokeWidth="1.5" />
          <circle cx="60" cy="102" r="1.4" fill={d} />
          <circle cx="60" cy="108" r="1.4" fill={d} />
        </>
      )
    case 'flannel':
      return (
        <>
          <path d={WIDE} fill={c} />
          {[18, 30, 42, 78, 90, 102].map((x) => (
            <path key={x} d={`M${x} 94 L${x} 120`} stroke={d} strokeWidth="3" opacity="0.55" />
          ))}
          {[98, 106, 114].map((y) => (
            <path key={y} d={`M8 ${y} L112 ${y}`} stroke={l} strokeWidth="2" opacity="0.55" />
          ))}
          {SEAMS(d)}
          <path d="M46 88 L54 100 L60 91 L66 100 L74 88 L74 93 L66 105 L60 96 L54 105 L46 93 Z" fill="#f4f1e6" />
          <path d="M60 96 L60 120" stroke={d} strokeWidth="1.5" />
        </>
      )
    case 'sweat':
      return (
        <>
          <path d={WIDE} fill={c} />
          {SEAMS(d)}
          <path d="M45 88 Q60 102 75 88" stroke={d} strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="3" y="115" width="114" height="5" fill={d} opacity="0.8" />
        </>
      )
    case 'hoodie':
      return (
        <>
          <ellipse cx="60" cy="90" rx="34" ry="13" fill={d} />
          <path d={WIDE} fill={c} />
          <ellipse cx="60" cy="88" rx="21" ry="8" fill={shade(c, -0.55)} opacity="0.7" />
          {SEAMS(d)}
          <path d="M40 108 L80 108 L88 120 L32 120 Z" fill={d} opacity="0.65" />
          <path d="M52 92 L50 108 M68 92 L70 108" stroke={l} strokeWidth="2" strokeLinecap="round" />
          <circle cx="50" cy="109" r="1.8" fill={l} />
          <circle cx="70" cy="109" r="1.8" fill={l} />
        </>
      )
    case 'guayabera':
      return (
        <>
          <path d={WIDE} fill={c} />
          {SEAMS(d)}
          <path d="M46 94 L46 120 M50 94 L50 120 M70 94 L70 120 M74 94 L74 120" stroke={d} strokeWidth="1.4" opacity="0.8" />
          <rect x="28" y="104" width="12" height="10" rx="1.5" fill="none" stroke={d} strokeWidth="1.4" />
          <rect x="80" y="104" width="12" height="10" rx="1.5" fill="none" stroke={d} strokeWidth="1.4" />
          <path d="M47 88 L55 99 L60 92 L65 99 L73 88 L72 93 L65 103 L60 97 L55 103 L48 93 Z" fill={l} />
        </>
      )
    case 'ruana':
      return (
        <>
          <path d="M4 120 C6 94 32 87 60 87 C88 87 114 94 116 120 Z" fill={c} />
          <path d="M47 87 L60 113 L73 87 Z" fill="#f4f1e6" />
          <path d="M47 87 L60 113 L73 87" stroke={d} strokeWidth="2" fill="none" />
          <path d="M6 110 L114 110" stroke="#f5b82e" strokeWidth="3" />
          <path d="M5 115 L115 115" stroke={d} strokeWidth="2" />
          <path d="M8 120 L8 114 M18 120 L18 114 M28 120 L28 114 M38 120 L38 114 M82 120 L82 114 M92 120 L92 114 M102 120 L102 114 M112 120 L112 114" stroke={l} strokeWidth="1.2" />
        </>
      )
    case 'jean':
      return (
        <>
          <path d={WIDE} fill={c} />
          {SEAMS(d)}
          <path d="M44 94 L44 120 M76 94 L76 120" stroke={l} strokeWidth="1.2" strokeDasharray="3 2" />
          <rect x="48" y="104" width="10" height="9" rx="1" fill="none" stroke={l} strokeWidth="1.2" />
          <rect x="62" y="104" width="10" height="9" rx="1" fill="none" stroke={l} strokeWidth="1.2" />
          <path d="M46 88 L60 102 L74 88 L74 94 L60 108 L46 94 Z" fill={d} />
          <circle cx="60" cy="110" r="1.6" fill="#f5b82e" />
        </>
      )
    case 'bomber':
      return (
        <>
          <path d={WIDE} fill={c} />
          {SEAMS(d)}
          <path d="M44 88 Q60 101 76 88 L76 95 Q60 108 44 95 Z" fill={d} />
          <path d="M60 99 L60 120" stroke={l} strokeWidth="2" />
          <rect x="3" y="114" width="114" height="6" fill={d} />
          <path d="M17 100 L33 94 M87 94 L103 100" stroke="#f5b82e" strokeWidth="3" strokeLinecap="round" />
        </>
      )
    case 'varsity':
      return (
        <>
          <path d={WIDE} fill={c} />
          <path d="M2 120 C3 100 9 92 25 88 L31 120 Z" fill="#fff8ea" />
          <path d="M118 120 C117 100 111 92 95 88 L89 120 Z" fill="#fff8ea" />
          <path d="M44 88 Q60 101 76 88 L76 95 Q60 108 44 95 Z" fill={d} />
          <circle cx="60" cy="104" r="1.8" fill="#fff8ea" />
          <circle cx="60" cy="112" r="1.8" fill="#fff8ea" />
          <rect x="68" y="102" width="12" height="12" rx="3" fill="#f5b82e" />
          <path d="M71 111 L71 105 L74 109 L77 105 L77 111" stroke="#1d1d22" strokeWidth="1.5" fill="none" strokeLinejoin="round" />
        </>
      )
    case 'puffer':
      return (
        <>
          <path d={WIDE} fill="#2c2f4d" />
          <path d="M20 120 C20 100 30 90 48 88 L72 88 C90 90 100 100 100 120 Z" fill={c} />
          <path d="M22 100 Q60 96 98 100 M20 109 Q60 105 100 109 M20 118 Q60 114 100 118" stroke={d} strokeWidth="2" fill="none" />
          <path d="M44 88 Q60 100 76 88 L76 94 Q60 106 44 94 Z" fill={d} />
          <path d="M60 98 L60 120" stroke={l} strokeWidth="1.8" />
        </>
      )
    case 'blazer':
      return (
        <>
          <path d={WIDE} fill={c} />
          {SEAMS(d)}
          <path d="M52 88 L60 106 L68 88 Z" fill="#f4f6f8" />
          <path d="M42 87 L55 114 L60 102 Z M78 87 L65 114 L60 102 Z" fill={d} />
          <circle cx="60" cy="112" r="1.8" fill={l} />
          <rect x="30" y="104" width="10" height="3" rx="1" fill="#f4f6f8" />
        </>
      )
    case 'tank':
      return (
        <>
          <path d={WIDE} fill={skin} />
          <path d="M30 120 C30 102 40 91 52 88 Q60 101 68 88 C80 91 90 102 90 120 Z" fill={c} />
          <path d="M50 88 L48 120 M70 88 L72 120" stroke={shade(c, -0.25)} strokeWidth="1.4" opacity="0.6" />
        </>
      )
    case 'jerseyco':
      return (
        <>
          <path d={WIDE} fill="#f5c518" />
          {SEAMS('#c99a00')}
          <path d="M46 88 L60 104 L74 88 L72 87 L60 98 L48 87 Z" fill="#3f51c9" />
          <path d="M2 112 C2 106 4 102 6 100 L24 100 L22 112 Z M118 112 C118 106 116 102 114 100 L96 100 L98 112 Z" fill="#3f51c9" />
          <circle cx="48" cy="106" r="4.4" fill="#fff" stroke="#e5253b" strokeWidth="1.5" />
          <path d="M44 118 L76 118" stroke="#e5253b" strokeWidth="3" />
        </>
      )
    case 'vest':
      return (
        <>
          <path d={WIDE} fill="#f4f1e6" />
          <path d="M26 120 C26 100 36 90 52 88 L60 110 L68 88 C84 90 94 100 94 120 Z" fill={c} />
          {[[44, 104], [60, 100], [76, 104], [36, 114], [52, 114], [68, 114], [84, 114]].map(([x, y]) => (
            <path key={`${x}${y}`} d={`M${x - 4} ${y} L${x} ${y - 4} L${x + 4} ${y} L${x} ${y + 4} Z`} fill="none" stroke={shade(c, -0.25)} strokeWidth="1.2" opacity="0.7" />
          ))}
          <path d="M52 88 L60 110 L68 88" stroke={shade(c, -0.3)} strokeWidth="2.4" fill="none" />
        </>
      )
    case 'overall':
      return (
        <>
          <path d={WIDE} fill="#f4f6f8" />
          <path d="M44 94 L76 94 L80 120 L40 120 Z" fill="#2f5fb3" />
          <path d="M44 94 L41 87 M76 94 L79 87" stroke="#2f5fb3" strokeWidth="5" strokeLinecap="round" />
          <rect x="52" y="102" width="16" height="9" rx="1.5" fill="none" stroke="#244a8c" strokeWidth="1.2" />
          <circle cx="44" cy="96" r="1.6" fill="#ffd21f" />
          <circle cx="76" cy="96" r="1.6" fill="#ffd21f" />
        </>
      )
    case 'raincoat':
      return (
        <>
          <ellipse cx="60" cy="90" rx="34" ry="13" fill={shade(c, -0.25)} />
          <path d={WIDE} fill={c} />
          <ellipse cx="60" cy="88" rx="21" ry="8" fill={shade(c, -0.55)} opacity="0.7" />
          {SEAMS(shade(c, -0.25))}
          <path d="M60 96 L60 120" stroke={shade(c, 0.35)} strokeWidth="2" />
          <path d="M3 113 L117 113" stroke="#fff" strokeWidth="3" opacity="0.65" />
          <circle cx="52" cy="104" r="1.5" fill={shade(c, 0.35)} />
          <circle cx="68" cy="104" r="1.5" fill={shade(c, 0.35)} />
        </>
      )
    case 'leather':
      return (
        <>
          <path d={WIDE} fill={c} />
          <path d="M8 118 C10 100 20 93 30 91" stroke={shade(c, 0.35)} strokeWidth="2" fill="none" opacity="0.6" />
          {SEAMS(shade(c, -0.3))}
          <path d="M40 87 L55 112 L60 100 L52 88 Z M80 87 L65 112 L60 100 L68 88 Z" fill={shade(c, -0.3)} />
          <path d="M60 100 L68 120" stroke={shade(c, 0.4)} strokeWidth="2" />
          <path d="M56 106 L66 108" stroke="#cfd6dc" strokeWidth="2" strokeLinecap="round" />
          <circle cx="42" cy="90" r="1.2" fill="#cfd6dc" />
          <circle cx="78" cy="90" r="1.2" fill="#cfd6dc" />
        </>
      )
    default:
      return <path d={WIDE} fill={c} />
  }
}


/** ¿El color es claro? Sirve para escoger si la marca va en tinta oscura o en blanco. */
function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150
}

/** Logos de las marcas de mentiritas: dibujos propios, centrados en (0,0) y de unos 24 de ancho. */
function BrandMark({ id, fg }: { id: string; fg: string }) {
  switch (id) {
    case 'nayki':
      return (
        <g fill={fg}>
          <path d="M-11 6 L-2 -6 L2 -6 L-7 6 Z" />
          <path d="M-1 6 L8 -6 L12 -6 L3 6 Z" />
        </g>
      )
    case 'starbuk':
      return (
        <>
          <path d="M-8 -6 L8 -6 L6 7 Q0 10 -6 7 Z" fill="#8a5a2b" />
          <path d="M8 -4 Q13 -3 11 2 Q10 4 7 4" stroke="#8a5a2b" strokeWidth="2" fill="none" />
          <path d="M0 -3 L1.4 0.2 L4.8 0.5 L2.2 2.6 L3 6 L0 4.2 L-3 6 L-2.2 2.6 L-4.8 0.5 L-1.4 0.2 Z" fill="#fff" />
        </>
      )
    case 'mcarepa':
      return (
        <>
          <circle cx="0" cy="1" r="9" fill="#f5b82e" stroke="#c88f0f" strokeWidth="1.5" />
          <circle cx="-3" cy="-1" r="1.2" fill="#c88f0f" />
          <circle cx="3" cy="3" r="1.2" fill="#c88f0f" />
          <circle cx="2" cy="-3" r="1" fill="#c88f0f" />
          <path d="M-3 -10 Q-5 -13 -3 -15 M3 -10 Q1 -13 3 -15" stroke={fg} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.7" />
        </>
      )
    case 'adidos':
      return (
        <g fill={fg}>
          <circle cx="-8" cy="3" r="4" />
          <circle cx="1" cy="0" r="3" />
          <circle cx="8" cy="-3" r="2" />
        </g>
      )
    case 'tomy':
      return (
        <>
          <path d="M0 -9 L8 4 L0 4 Z" fill="#fff" stroke={fg} strokeWidth="1" />
          <path d="M-1 -6 L-1 4 L-8 4 Z" fill="#3f51c9" />
          <path d="M-10 6 Q0 10 10 6" stroke={fg} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      )
    case 'balensiaga':
      return (
        <>
          <path d="M-10 -5 L-5 -9 L5 -9 L10 -5 L10 5 L5 9 L-5 9 L-10 5 Z" fill="#111" stroke={fg} strokeWidth="1" />
          <rect x="-6" y="-1.6" width="12" height="3.2" fill={fg} />
        </>
      )
    case 'suprema':
      return (
        <>
          <rect x="-13" y="-5" width="26" height="10" rx="1.5" fill="#3f51c9" />
          <path d="M-9 -1 L9 -1 M-9 2 L4 2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )
    case 'guchi':
      return (
        <>
          <circle cx="0" cy="0" r="10" fill="none" stroke="#c88f0f" strokeWidth="1.5" />
          <path d="M-7 -4 H-1 M-4 -4 V6 M1 -4 H7 M4 -4 V6" stroke="#f5b82e" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </>
      )
    default:
      return null
  }
}

/** Fondo con patrón de marca, suave para que el avatar siga siendo lo principal. */
function PatternBg({ id }: { id: string }) {
  if (id === 'none') return null
  const pid = `av-pat-${id}`
  return (
    <>
      <defs>
        {id === 'stars' && (
          <pattern id={pid} width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M6 3 L7.2 6 L10.4 6.2 L8 8.2 L8.8 11.4 L6 9.6 L3.2 11.4 L4 8.2 L1.6 6.2 L4.8 6 Z" fill="#f5b82e" opacity="0.7" />
          </pattern>
        )}
        {id === 'chevron' && (
          <pattern id={pid} width="24" height="20" patternUnits="userSpaceOnUse">
            <path d="M2 14 L8 6 L10 6 L4 14 Z M9 14 L15 6 L17 6 L11 14 Z" fill="#3f51c9" opacity="0.45" />
          </pattern>
        )}
        {id === 'arepas' && (
          <pattern id={pid} width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="8" r="5" fill="#f5b82e" opacity="0.7" />
            <circle cx="6.5" cy="7" r="0.9" fill="#c88f0f" />
            <circle cx="10" cy="9.5" r="0.9" fill="#c88f0f" />
          </pattern>
        )}
        {id === 'dots' && (
          <pattern id={pid} width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="5" cy="5" r="3" fill="#fff" opacity="0.8" />
            <circle cx="14" cy="14" r="3" fill="#fff" opacity="0.8" />
          </pattern>
        )}
        {id === 'stripes' && (
          <pattern id={pid} width="14" height="14" patternUnits="userSpaceOnUse">
            <rect width="14" height="7" fill="#fff" opacity="0.55" />
          </pattern>
        )}
        {id === 'flowers' && (
          <pattern id={pid} width="30" height="30" patternUnits="userSpaceOnUse">
            <g fill="#ff8fd8" opacity="0.85">
              <circle cx="9" cy="5" r="2.6" />
              <circle cx="9" cy="13" r="2.6" />
              <circle cx="5" cy="9" r="2.6" />
              <circle cx="13" cy="9" r="2.6" />
            </g>
            <circle cx="9" cy="9" r="2" fill="#f5b82e" />
            <circle cx="24" cy="23" r="2" fill="#7fdc9a" opacity="0.8" />
          </pattern>
        )}
        {id === 'mountains' && (
          <pattern id={pid} width="40" height="30" patternUnits="userSpaceOnUse">
            <path d="M0 26 L10 10 L16 18 L24 6 L40 26 Z" fill="#3a9b5c" opacity="0.5" />
          </pattern>
        )}
        {id === 'monogram' && (
          <pattern id={pid} width="26" height="26" patternUnits="userSpaceOnUse">
            <path d="M3 5 H9 M6 5 V13 M10 5 H16 M13 5 V13" stroke="#c88f0f" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7" />
          </pattern>
        )}
      </defs>
      <rect x="-8" y="2" width="136" height="136" fill={`url(#${pid})`} />
    </>
  )
}


const STUD_Y = 63

/** Aretes y argollas en las orejas. */
function JewelItem({ id }: { id: string }) {
  if (id === 'studs')
    return (
      <g fill="#f5b82e" stroke="#c88f0f" strokeWidth="0.8">
        <circle cx="35.5" cy={STUD_Y} r="2.6" />
        <circle cx="84.5" cy={STUD_Y} r="2.6" />
      </g>
    )
  if (id === 'pearl')
    return (
      <g fill="#fff8ea" stroke="#d8cfb8" strokeWidth="0.8">
        <circle cx="35.5" cy={STUD_Y} r="2.7" />
        <circle cx="84.5" cy={STUD_Y} r="2.7" />
      </g>
    )
  if (id === 'emerald')
    return (
      <g>
        {[35.5, 84.5].map((x) => (
          <g key={x}>
            <path d={`M${x - 2.6} ${STUD_Y - 3.6} H${x + 2.6} L${x + 3.4} ${STUD_Y} L${x + 2.6} ${STUD_Y + 3.6} H${x - 2.6} L${x - 3.4} ${STUD_Y} Z`} fill="#2dd4a0" stroke="#128a68" strokeWidth="0.9" />
            <path d={`M${x - 1.4} ${STUD_Y - 2} H${x + 1.4}`} stroke="#d7fff0" strokeWidth="0.9" strokeLinecap="round" />
          </g>
        ))}
      </g>
    )
  if (id === 'hoops')
    return (
      <g fill="none" stroke="#f5b82e" strokeWidth="1.8">
        <circle cx="35" cy="69" r="5" />
        <circle cx="85" cy="69" r="5" />
      </g>
    )
  if (id === 'diamond')
    return (
      <g>
        {[35.5, 84.5].map((x) => (
          <g key={x}>
            <path d={`M${x} ${STUD_Y - 4} L${x + 3.4} ${STUD_Y} L${x} ${STUD_Y + 4} L${x - 3.4} ${STUD_Y} Z`} fill="#dff4ff" stroke="#7ccfff" strokeWidth="0.9" />
            <path d={`M${x - 3.4} ${STUD_Y} L${x + 3.4} ${STUD_Y}`} stroke="#7ccfff" strokeWidth="0.6" />
            <path d={`M${x + 5} ${STUD_Y - 6} L${x + 5} ${STUD_Y - 2} M${x + 3} ${STUD_Y - 4} L${x + 7} ${STUD_Y - 4}`} stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
          </g>
        ))}
      </g>
    )
  return null
}

/** Mano levantada con reloj, abajo a la derecha. */
function WatchItem({ id, skin, sleeve }: { id: string; skin: string; sleeve: string }) {
  if (id === 'none') return null
  const strap = id === 'kasio' ? '#1d1d22' : id === 'smart' ? '#2c2f4d' : id === 'patok' ? '#6e4a26' : '#f5b82e'
  return (
    <g>
      <path d="M88 142 L93 110" stroke={skin} strokeWidth="13" strokeLinecap="round" />
      <circle cx="93.5" cy="105" r="8" fill={skin} />
      <path d="M87 143 L89 131" stroke={sleeve} strokeWidth="17" strokeLinecap="butt" />
      <g transform="translate(90.4 120) rotate(9)">
        <rect x="-7.5" y="-3.2" width="15" height="6.4" rx="1" fill={strap} />
        {id === 'kasio' && (
          <>
            <rect x="-5.5" y="-4.4" width="11" height="8.8" rx="1.2" fill="#2c2f4d" stroke="#9aa3ad" strokeWidth="0.8" />
            <path d="M-3.5 -1.6 H3.5 M-3.5 1 H1.5" stroke="#9be7a8" strokeWidth="1.2" strokeLinecap="round" />
          </>
        )}
        {id === 'smart' && (
          <>
            <rect x="-5.2" y="-5.6" width="10.4" height="11.2" rx="3" fill="#111" stroke="#9aa3ad" strokeWidth="0.8" />
            <circle cx="-1.6" cy="-1.4" r="1.4" fill="#ff5468" />
            <circle cx="1.8" cy="1.6" r="1.4" fill="#2dd4a0" />
          </>
        )}
        {id === 'rolax' && (
          <>
            <circle cx="0" cy="0" r="6.4" fill="#f5b82e" stroke="#c88f0f" strokeWidth="0.9" />
            <circle cx="0" cy="0" r="4.5" fill="#1e3a8a" />
            <path d="M0 -3.4 V0 L2.2 1.2" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" fill="none" />
            <circle cx="0" cy="-5.6" r="0.9" fill="#fff" />
          </>
        )}
        {id === 'audemar' && (
          <>
            <path d="M-3 -6.4 H3 L6.4 -3 V3 L3 6.4 H-3 L-6.4 3 V-3 Z" fill="#d9dde3" stroke="#8d95a0" strokeWidth="0.9" />
            <path d="M-2.6 -4.4 H2.6 L4.4 -2.6 V2.6 L2.6 4.4 H-2.6 L-4.4 2.6 V-2.6 Z" fill="#2c2f4d" />
            <path d="M-3.6 -1 H3.6 M-3.6 1.4 H3.6" stroke="#4a5080" strokeWidth="0.8" />
            {[[-5.6, -2], [5.6, -2], [-5.6, 2], [5.6, 2]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="0.6" fill="#8d95a0" />
            ))}
          </>
        )}
        {id === 'patok' && (
          <>
            <rect x="-5.4" y="-6.4" width="10.8" height="12.8" rx="4.4" fill="#f5b82e" stroke="#c88f0f" strokeWidth="0.9" />
            <rect x="-3.8" y="-4.8" width="7.6" height="9.6" rx="3" fill="#fff8ea" />
            <path d="M0 -3 V0 H2" stroke="#1d1d22" strokeWidth="0.8" strokeLinecap="round" fill="none" />
            <circle cx="0" cy="3" r="0.7" fill="#c88f0f" />
          </>
        )}
      </g>
    </g>
  )
}

function HatItem({ id }: { id: string }) {
  switch (id) {
    case 'cap':
      return (
        <>
          <path d="M35 43 C34 17 86 17 85 43 Q60 49 35 43 Z" fill="#3f51c9" />
          <path d="M60 18 L60 44" stroke="#2b3a9e" strokeWidth="1" opacity="0.5" />
          <circle cx="60" cy="19" r="2.4" fill="#f5b82e" />
          <path d="M34 44 Q60 50 86 44 L87 47 Q60 54 33 47 Z" fill="#2b3a9e" />
          <path d="M30 47 Q60 56 90 47 Q89 52 82 53 Q60 59 38 53 Q31 52 30 47 Z" fill="#243187" />
        </>
      )
    case 'snap':
      return (
        <>
          <path d="M36 42 C36 20 84 20 84 42 Q60 47 36 42 Z" fill="#1d1d22" />
          <path d="M60 21 L60 43" stroke="#3a3a44" strokeWidth="1" />
          <path d="M26 45 Q60 53 94 45 L92 50 Q60 58 28 50 Z" fill="#e5253b" />
          <path d="M28 50 Q60 58 92 50" stroke="#ffd21f" strokeWidth="1.4" fill="none" />
        </>
      )
    case 'trucker':
      return (
        <>
          <path d="M35 43 C34 19 86 19 85 43 Q60 49 35 43 Z" fill="#e5253b" />
          <path d="M44 41 C44 25 76 25 76 41 Q60 45 44 41 Z" fill="#f4f1e6" />
          <path d="M34 44 Q60 50 86 44 L87 47 Q60 54 33 47 Z" fill="#b01c2e" />
          <path d="M30 47 Q60 56 90 47 Q89 52 82 53 Q60 59 38 53 Q31 52 30 47 Z" fill="#f4f1e6" stroke="#b01c2e" strokeWidth="1" />
        </>
      )
    case 'band':
      return <path d="M35 40 Q60 30 85 40 L85 46 Q60 36 35 46 Z" fill="#ff5468" />
    case 'bandana':
      return (
        <>
          <path d="M35 46 C36 22 84 22 85 46 Q60 38 35 46 Z" fill="#e5253b" />
          <circle cx="48" cy="34" r="1.8" fill="#fff" />
          <circle cx="62" cy="30" r="1.8" fill="#fff" />
          <circle cx="74" cy="36" r="1.8" fill="#fff" />
          <path d="M84 44 L98 52 L90 56 Z" fill="#e5253b" />
        </>
      )
    case 'beanie':
      return (
        <>
          <path d="M35 46 C34 16 86 16 85 46 Z" fill="#f5b82e" />
          <rect x="33" y="39" width="54" height="10" rx="5" fill="#c88f0f" />
          <circle cx="60" cy="15" r="6" fill="#fff8ea" />
        </>
      )
    case 'grad':
      return (
        <>
          <path d="M44 38 L44 50 Q60 57 76 50 L76 38 Z" fill="#1d1d22" />
          <path d="M24 34 L60 20 L96 34 L60 48 Z" fill="#2c2f4d" />
          <path d="M60 34 L90 38 L90 52" stroke="#f5b82e" strokeWidth="2" fill="none" />
          <circle cx="90" cy="54" r="3" fill="#f5b82e" />
        </>
      )
    case 'cowboy':
      return (
        <>
          <path d="M18 48 Q60 60 102 48 Q94 38 86 40 L84 28 Q60 12 36 28 L34 40 Q26 38 18 48 Z" fill="#9a6a3a" />
          <path d="M35 38 Q60 46 85 38 L85 33 Q60 41 35 33 Z" fill="#3a2412" />
        </>
      )
    case 'moto':
      return (
        <>
          <path d="M31 56 C29 12 91 12 89 56 L89 62 L31 62 Z" fill="#e5253b" />
          <path d="M38 36 Q60 28 82 36 L82 48 Q60 54 38 48 Z" fill="#1d1d22" opacity="0.85" />
          <path d="M40 38 Q50 34 58 36" stroke="#fff" strokeWidth="2" fill="none" opacity="0.6" />
          <rect x="31" y="56" width="58" height="6" fill="#8f1d22" />
        </>
      )
    case 'beret':
      return (
        <>
          <path d="M31 43 C28 20 74 10 92 26 C97 34 92 42 86 44 Q58 36 31 43 Z" fill="#c1272d" />
          <path d="M33 42 Q58 35 85 43" stroke="#8f1d22" strokeWidth="2.4" fill="none" />
          <circle cx="68" cy="16" r="2.6" fill="#8f1d22" />
        </>
      )
    case 'straw':
      return (
        <>
          <ellipse cx="60" cy="43" rx="42" ry="9" fill="#e8cf8a" stroke="#c4a55a" strokeWidth="1.2" />
          <path d="M41 43 C41 21 79 21 79 43 Z" fill="#f0dc9a" stroke="#c4a55a" strokeWidth="1.2" />
          <path d="M41 36 L79 36" stroke="#e5253b" strokeWidth="5" />
          <path d="M26 44 Q60 52 94 44" stroke="#c4a55a" strokeWidth="1" fill="none" strokeDasharray="3 2" />
        </>
      )
    case 'aguadeno':
      return (
        <>
          <ellipse cx="60" cy="43" rx="38" ry="7.5" fill="#fbf3dc" stroke="#d9c99a" strokeWidth="1.2" />
          <path d="M43 43 L45 26 Q60 20 75 26 L77 43 Z" fill="#fbf3dc" stroke="#d9c99a" strokeWidth="1.2" />
          <path d="M44 35 L76 35 L76.6 40 L43.4 40 Z" fill="#1d1d22" />
          <path d="M23 44 Q60 52 97 44" stroke="#e5253b" strokeWidth="1.6" fill="none" />
        </>
      )
    case 'cyclist':
      return (
        <>
          <path d="M33 47 C31 15 89 15 87 47 Z" fill="#2dd4a0" />
          <path d="M44 24 L50 42 M58 20 L60 42 M72 24 L70 42" stroke="#128a68" strokeWidth="3" strokeLinecap="round" />
          <path d="M35 46 L37 58 M85 46 L83 58" stroke="#1d1d22" strokeWidth="1.6" />
          <path d="M33 45 Q60 52 87 45 L87 48 Q60 55 33 48 Z" fill="#128a68" />
        </>
      )
    case 'santa':
      return (
        <>
          <path d="M35 44 C34 22 56 12 78 14 Q97 17 99 36 Q96 41 94 43 Q62 36 35 44 Z" fill="#e5253b" />
          <path d="M33 41 Q60 49 87 41 L88 47 Q60 55 32 47 Z" fill="#fff" />
          <circle cx="98" cy="37" r="6" fill="#fff" />
        </>
      )
    case 'bucket':
      return (
        <>
          <path d="M36 44 C35 24 85 24 84 44 Z" fill="#8a9a5b" />
          <path d="M24 49 Q60 40 96 49 Q92 54 84 52 Q60 44 36 52 Q28 54 24 49 Z" fill="#6f7f45" />
          <path d="M36 44 Q60 50 84 44 L84 40 Q60 46 36 40 Z" fill="#f4f1de" />
        </>
      )
    case 'vueltiao':
      return (
        <>
          <ellipse cx="60" cy="43" rx="46" ry="10" fill="#efe0ae" stroke="#2b2b30" strokeWidth="1.5" />
          <path d="M40 43 C40 20 80 20 80 43 Z" fill="#efe0ae" stroke="#2b2b30" strokeWidth="1.5" />
          <path d="M41 36 L79 36 M42 31 L78 31 M44 26 L76 26" stroke="#2b2b30" strokeWidth="2.2" strokeDasharray="4 3" />
          <path d="M20 43 Q60 53 100 43" stroke="#2b2b30" strokeWidth="2" strokeDasharray="5 3" fill="none" />
        </>
      )
    case 'top':
      return (
        <>
          <rect x="41" y="8" width="38" height="34" rx="3" fill="#1d1d22" />
          <rect x="41" y="31" width="38" height="7" fill="#e5253b" />
          <ellipse cx="60" cy="42" rx="32" ry="6" fill="#2c2f4d" />
        </>
      )
    case 'crown':
      return (
        <>
          <path d="M38 38 L38 14 L50 26 L60 8 L70 26 L82 14 L82 38 Z" fill="#f5b82e" stroke="#c88f0f" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="60" cy="30" r="3" fill="#e5253b" />
          <circle cx="46" cy="32" r="2" fill="#3f51c9" />
          <circle cx="74" cy="32" r="2" fill="#2dd4a0" />
        </>
      )
    default:
      return null
  }
}

const FRECKLES: [number, number][] = [
  [46, 64],
  [50, 67],
  [43, 68],
  [70, 64],
  [74, 67],
  [77, 68],
]

function FaceItem({ id, hair }: { id: string; hair: string }) {
  switch (id) {
    case 'freckles':
      return (
        <g fill="#b5703f" opacity="0.7">
          {FRECKLES.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" />
          ))}
        </g>
      )
    case 'mask':
      return (
        <>
          <path d="M42 62 Q60 58 78 62 L76 77 Q60 85 44 77 Z" fill="#cfe8f5" stroke="#8fb8cf" strokeWidth="1" />
          <path d="M44 66 L76 66 M44 70 L76 70" stroke="#8fb8cf" strokeWidth="1" />
          <path d="M42 63 L36 58 M78 63 L84 58" stroke="#8fb8cf" strokeWidth="1.2" />
        </>
      )
    case 'goatee':
      return <path d="M53 74 Q60 90 67 74 Q60 79 53 74 Z" fill={hair} />
    case 'bandaid':
      return (
        <g transform="rotate(-28 75 66)">
          <rect x="66" y="63" width="18" height="6.5" rx="3.2" fill="#f1c9a0" stroke="#d9a77a" strokeWidth="0.8" />
          <rect x="72" y="63" width="6" height="6.5" fill="#e8b88a" />
        </g>
      )
    case 'lipstick':
      return <path d="M52 69 Q56 65.5 60 67.5 Q64 65.5 68 69 Q60 78 52 69 Z" fill="#e5253b" opacity="0.88" />
    case 'glitter':
      return (
        <g fill="#7ccfff">
          {[[44, 66], [48, 70], [42, 71], [76, 66], [72, 70], [78, 71]].map(([x, y], i) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill={i % 2 ? '#ff8fd8' : '#7ccfff'} />
          ))}
          <path d="M45 61 V65 M43 63 H47" stroke="#f5b82e" strokeWidth="1" strokeLinecap="round" />
          <path d="M75 61 V65 M73 63 H77" stroke="#f5b82e" strokeWidth="1" strokeLinecap="round" />
        </g>
      )
    case 'nosering':
      return <circle cx="57" cy="65" r="2" fill="none" stroke="#f5b82e" strokeWidth="1.2" />
    case 'mustache':
      return <path d="M44 70 Q52 63 60 67 Q68 63 76 70 Q68 74 60 71 Q52 74 44 70 Z" fill={hair} />
    case 'beard':
      return <path d="M37 60 Q38 90 60 92 Q82 90 83 60 Q80 77 60 77 Q40 77 37 60 Z" fill={hair} />
    case 'flag':
      return (
        <g opacity="0.9">
          {[38, 68].map((x) => (
            <g key={x}>
              <rect x={x} y="62" width="14" height="3" fill="#f5c518" />
              <rect x={x} y="65" width="14" height="3" fill="#3f51c9" />
              <rect x={x} y="68" width="14" height="3" fill="#e5253b" />
            </g>
          ))}
        </g>
      )
    default:
      return null
  }
}

const LEI: [number, number, string][] = [
  [42, 90, '#ff5468'],
  [48, 96, '#f5b82e'],
  [55, 100, '#fff'],
  [60, 102, '#ff5468'],
  [65, 100, '#f5b82e'],
  [72, 96, '#fff'],
  [78, 90, '#ff5468'],
]

const PEARLS: [number, number][] = [[44.0, 89.0], [48.0, 93.2], [52.0, 96.1], [56.0, 97.9], [60.0, 98.5], [64.0, 97.9], [68.0, 96.1], [72.0, 93.2], [76.0, 89.0]]

function NeckItem({ id }: { id: string }) {
  switch (id) {
    case 'lanyard':
      return (
        <>
          <path d="M50 88 L58 112 M70 88 L62 112" stroke="#3f51c9" strokeWidth="2.5" fill="none" />
          <rect x="52" y="110" width="16" height="12" rx="2" fill="#fff" stroke="#9aa3ad" />
          <rect x="54" y="113" width="5" height="5" fill="#3f51c9" />
        </>
      )
    case 'bowtie':
      return (
        <>
          <path d="M60 95 L46 89 L46 101 Z M60 95 L74 89 L74 101 Z" fill="#3f51c9" />
          <circle cx="60" cy="95" r="3.5" fill="#2b3a9e" />
        </>
      )
    case 'scarf':
      return (
        <>
          <path d="M40 87 Q60 99 80 87 L82 97 Q60 109 38 97 Z" fill="#f5b82e" />
          <path d="M68 99 L78 100 L76 120 L66 118 Z" fill="#f5b82e" stroke="#c88f0f" strokeWidth="1" />
        </>
      )
    case 'tie':
      return (
        <>
          <path d="M56 89 L64 89 L63 94 L57 94 Z" fill="#2b3a9e" />
          <path d="M57 94 L63 94 L66 100 L60 120 L54 100 Z" fill="#3f51c9" />
          <path d="M58 100 L62 104" stroke="#a9b4ff" strokeWidth="1" />
        </>
      )
    case 'kerchief':
      return (
        <>
          <path d="M41 88 Q60 97 79 88 L60 113 Z" fill="#e5253b" />
          <circle cx="52" cy="95" r="1.4" fill="#fff" />
          <circle cx="60" cy="100" r="1.4" fill="#fff" />
          <circle cx="68" cy="95" r="1.4" fill="#fff" />
        </>
      )
    case 'silver':
      return (
        <>
          <path d="M44 88 Q60 110 76 88" stroke="#cfd6dc" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeDasharray="1 3.6" />
          <rect x="57.6" y="100" width="4.8" height="12" rx="1.4" fill="#cfd6dc" stroke="#8d95a0" strokeWidth="0.8" />
          <rect x="55.5" y="103" width="9" height="3.4" rx="1.2" fill="#cfd6dc" stroke="#8d95a0" strokeWidth="0.8" />
        </>
      )
    case 'carriel':
      return (
        <>
          <path d="M42 88 L82 120" stroke="#6e4a26" strokeWidth="5" />
          <path d="M42 88 L82 120" stroke="#a87440" strokeWidth="1.2" strokeDasharray="2 2" />
          <rect x="68" y="106" width="20" height="15" rx="3" fill="#8a5a2b" stroke="#6e4a26" strokeWidth="1" />
          <path d="M68 111 L88 111" stroke="#6e4a26" strokeWidth="1.2" />
          <circle cx="78" cy="114" r="1.6" fill="#f5b82e" />
        </>
      )
    case 'pearls':
      return (
        <g>
          {PEARLS.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.7" fill="#fff8ea" stroke="#d8cfb8" strokeWidth="0.8" />
          ))}
        </g>
      )
    case 'lei':
      return (
        <g>
          {LEI.map(([x, y, c]) => (
            <circle key={x} cx={x} cy={y} r="4" fill={c} stroke="#00000022" />
          ))}
        </g>
      )
    case 'chain':
      return (
        <>
          <path d="M44 88 Q60 112 76 88" stroke="#f5b82e" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeDasharray="1 4.5" />
          <path d="M44 88 Q60 112 76 88" stroke="#c88f0f" strokeWidth="1" fill="none" />
          <circle cx="60" cy="106" r="6" fill="#f5b82e" stroke="#c88f0f" strokeWidth="1.5" />
          <path d="M60 102 L60 110" stroke="#c88f0f" strokeWidth="1.5" />
        </>
      )
    default:
      return null
  }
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
    <svg viewBox="-8 2 136 136" width={size} height={size} role="img" aria-label={`Avatar${label ? ` con ${label.toLowerCase()}` : ''}`} className={`block shrink-0 overflow-hidden rounded-full border-2 border-line ${className}`} style={{ background: BACKGROUNDS[config.bg] }}>
      <PatternBg id={config.pattern} />
      <LevelDeco level={level} />
      <g className={animate ? 'av-breathe' : undefined}>
      <HairBack style={config.hair} color={hair} />
      {config.top !== 'none' ? <TopItem id={config.top} c={TOP_COLORS[config.topColor]} skin={skin} /> : (
        <>
          <path d={BODY} fill={outfit.color} />
          {outfit.front}
        </>
      )}
      {config.logo !== 'none' && (
        <g transform="translate(60 101)">
          <BrandMark id={config.logo} fg={isLight(config.top !== 'none' ? TOP_COLORS[config.topColor] : OUTFITS[config.profession].color) ? '#1d1d22' : '#fff'} />
        </g>
      )}
      <NeckItem id={config.neck} />
      <WatchItem id={config.watch} skin={skin} sleeve={config.top !== 'none' ? TOP_COLORS[config.topColor] : OUTFITS[config.profession].color} />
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
      <JewelItem id={config.jewel} />
      <FaceItem id={config.face} hair={hair} />
      {config.hat !== 'none' ? (
        <g transform={['cap', 'snap', 'trucker'].includes(config.hat) ? 'translate(0 -7)' : undefined}>
          <HatItem id={config.hat} />
        </g>
      ) : (
        outfit.hat
      )}
      {config.logo !== 'none' && ['cap', 'snap', 'trucker', 'bucket', 'beanie'].includes(config.hat) && (
        <g transform={`translate(60 ${['cap', 'snap', 'trucker'].includes(config.hat) ? 27 : 33}) scale(0.55)`}>
          <BrandMark id={config.logo} fg="#fff" />
        </g>
      )}
      <Accessories kind={accessory} />
      </g>
    </svg>
  )
}
