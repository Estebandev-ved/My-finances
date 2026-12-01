/**
 * Tití, la mascota de Myfinance (mono tití cabeciblanco de Colombia). Dibujado en SVG plano con mucha personalidad
 * (cabeza grande, ojos enormes con brillo, cresta con mechones, bufanda maíz y cejas que actúan). Cada ánimo sirve
 * para un momento real (ver docs/estilo-titi.md). Parpadea, mueve la cola y respira; todo se apaga con "reducir movimiento".
 */
export type TitiMood = 'neutral' | 'happy' | 'worried' | 'celebrate' | 'thinking' | 'sleeping' | 'surprised'

export const TITI_MOODS: { id: TitiMood; label: string; use: string }[] = [
  { id: 'neutral', label: 'Normal', use: 'Inicio y mensajes de todos los días' },
  { id: 'happy', label: 'Contento', use: 'Cuando anotas o cumples algo' },
  { id: 'worried', label: 'Preocupado', use: 'Ciclo apretado, gasto grande, racha en peligro' },
  { id: 'celebrate', label: 'Celebrando', use: 'Ruta completa, meta lograda, hitos de racha' },
  { id: 'thinking', label: 'Pensando', use: 'Cargando, el Coach analiza' },
  { id: 'sleeping', label: 'Dormido', use: 'De noche y cuando llevas días sin entrar' },
  { id: 'surprised', label: 'Sorprendido', use: 'Errores, sin conexión, cosas nuevas' },
]

const INK = '#1a1b2e'
const FUR = '#8A6450'
const FUR_D = '#664636'
const SKIN = '#F0D2AC'
const CREAM = '#FFF8EA'
const GOLD = '#F5B82E'
const GOLD_D = '#C88F0F'
const BLUSH = '#FF8F73'
const MOUTH = '#5B2A2A'

const CONFETTI: [number, number, string][] = [
  [26, 44, GOLD],
  [168, 38, '#7FDC9A'],
  [16, 90, BLUSH],
  [178, 80, GOLD],
  [44, 16, '#A9B4FF'],
  [150, 14, BLUSH],
]

const EX = [80, 120]
const EY = 100

function Eyes({ mood }: { mood: TitiMood }) {
  if (mood === 'celebrate')
    return (
      <>
        {EX.map((x) => (
          <path key={x} d={`M${x - 11} ${EY + 5} Q${x} ${EY - 11} ${x + 11} ${EY + 5}`} fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        ))}
      </>
    )
  if (mood === 'sleeping')
    return (
      <>
        {EX.map((x) => (
          <path key={x} d={`M${x - 10} ${EY} Q${x} ${EY + 9} ${x + 10} ${EY}`} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        ))}
      </>
    )
  const big = mood === 'surprised'
  const look = mood === 'thinking' ? { x: 4, y: -5 } : mood === 'worried' ? { x: 0, y: 4 } : { x: 0, y: 0 }
  const pr = big ? 4.5 : 8.5
  return (
    <g className="titi-eyes">
      {EX.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={EY} rx={big ? 14.5 : 13} ry={big ? 17 : 15} fill="#fff" stroke={INK} strokeWidth="3" />
          <circle cx={x + look.x} cy={EY + look.y + (big ? 0 : 2)} r={pr} fill={INK} />
          {!big && <circle cx={x + look.x + 3} cy={EY + look.y - 2} r="3" fill="#fff" />}
          {!big && <circle cx={x + look.x - 3} cy={EY + look.y + 6} r="1.5" fill="#fff" />}
        </g>
      ))}
    </g>
  )
}

function Brows({ mood }: { mood: TitiMood }) {
  const b = { fill: 'none', stroke: INK, strokeWidth: 5.5, strokeLinecap: 'round' as const }
  if (mood === 'worried')
    return (
      <>
        <path d="M65 84 L92 72" {...b} />
        <path d="M135 84 L108 72" {...b} />
      </>
    )
  if (mood === 'thinking')
    return (
      <>
        <path d="M68 78 L92 80" {...b} />
        <path d="M108 70 Q121 62 134 71" {...b} />
      </>
    )
  if (mood === 'surprised')
    return (
      <>
        <path d="M66 74 Q80 62 94 72" {...b} />
        <path d="M106 72 Q120 62 134 74" {...b} />
      </>
    )
  if (mood === 'happy')
    return (
      <>
        <path d="M67 78 Q80 70 93 77" {...b} />
        <path d="M107 77 Q120 70 133 78" {...b} />
      </>
    )
  return null
}

function Mouth({ mood }: { mood: TitiMood }) {
  const line = { fill: 'none', stroke: INK, strokeWidth: 4.5, strokeLinecap: 'round' as const }
  const tongue = (y: number) => <path d={`M91 ${y} Q100 ${y - 7} 109 ${y} Q100 ${y + 9} 91 ${y} Z`} fill={BLUSH} />
  switch (mood) {
    case 'happy':
      return (
        <>
          <path d="M84 118 Q100 144 116 118 Z" fill={MOUTH} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
          {tongue(131)}
        </>
      )
    case 'celebrate':
      return (
        <>
          <path d="M79 116 Q100 152 121 116 Z" fill={MOUTH} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
          {tongue(135)}
        </>
      )
    case 'worried':
      return <path d="M89 130 Q100 118 111 130" {...line} />
    case 'thinking':
      return <path d="M91 126 Q101 122 111 127" {...line} />
    case 'sleeping':
      return <path d="M93 122 Q100 128 107 122" {...line} />
    case 'surprised':
      return <ellipse cx="100" cy="127" rx="7.5" ry="10" fill={MOUTH} stroke={INK} strokeWidth="3.5" />
    default:
      return <path d="M86 120 Q100 135 114 120" {...line} />
  }
}

/**
 * `size`: píxeles, un texto de CSS ("100%") o "auto" para que lo decida la clase (ej. `w-32`).
 * `face`: solo la cabeza, para fotos de perfil redondas.
 */
export function Titi({ mood = 'neutral', size = 120, animate = true, face = false, className = '', label }: { mood?: TitiMood; size?: number | string; animate?: boolean; face?: boolean; className?: string; label?: string }) {
  const cheers = mood === 'celebrate'
  const think = mood === 'thinking'
  const blush = mood === 'happy' || cheers
  const dims = size === 'auto' ? { className: `h-auto ${className}` } : { width: size, height: size, className }
  return (
    <svg {...dims} viewBox={face ? '30 14 140 140' : '0 0 200 200'} role="img" aria-label={label ?? `Tití, ${TITI_MOODS.find((m) => m.id === mood)?.label.toLowerCase()}`}>
      <ellipse cx="100" cy="196" rx="56" ry="5" fill="#000" opacity=".14" />
      {cheers && CONFETTI.map(([x, y, c]) => <rect key={`${x}-${y}`} x={x} y={y} width="9" height="9" rx="2.5" fill={c} transform={`rotate(${(x + y) % 70} ${x + 4} ${y + 4})`} />)}

      <g className={animate ? 'titi-tail' : undefined}>
        <path d="M136 178 Q192 172 180 130 Q174 106 150 116" fill="none" stroke={FUR_D} strokeWidth="18" strokeLinecap="round" />
        <path d="M136 178 Q192 172 180 130 Q174 106 150 116" fill="none" stroke={FUR} strokeWidth="13" strokeLinecap="round" />
      </g>

      <g className={animate ? 'titi-body' : undefined}>
        {/* pies y cuerpo */}
        <ellipse cx="72" cy="191" rx="17" ry="8" fill={FUR_D} />
        <ellipse cx="128" cy="191" rx="17" ry="8" fill={FUR_D} />
        <ellipse cx="100" cy="170" rx="41" ry="27" fill={FUR_D} />
        <ellipse cx="100" cy="167" rx="41" ry="26" fill={FUR} />
        <ellipse cx="100" cy="172" rx="24" ry="18" fill={SKIN} />

        {/* brazos */}
        {cheers ? (
          <>
            <path d="M66 156 Q40 146 36 112" fill="none" stroke={FUR} strokeWidth="17" strokeLinecap="round" />
            <path d="M134 156 Q160 146 164 112" fill="none" stroke={FUR} strokeWidth="17" strokeLinecap="round" />
            <circle cx="36" cy="106" r="11" fill={SKIN} />
            <circle cx="164" cy="106" r="11" fill={SKIN} />
          </>
        ) : (
          <>
            <ellipse cx="62" cy="168" rx="12" ry="21" transform="rotate(14 62 168)" fill={FUR} />
            <circle cx="58" cy="184" r="9" fill={SKIN} />
            {!think && (
              <>
                <ellipse cx="138" cy="168" rx="12" ry="21" transform="rotate(-14 138 168)" fill={FUR} />
                <circle cx="142" cy="184" r="9" fill={SKIN} />
              </>
            )}
          </>
        )}

        {/* bufanda maíz */}
        <ellipse cx="100" cy="156" rx="40" ry="11" fill={GOLD_D} />
        <ellipse cx="100" cy="153" rx="40" ry="10" fill={GOLD} />
        <path d="M112 156 L130 158 L126 180 L110 176 Z" fill={GOLD} stroke={GOLD} strokeWidth="3" strokeLinejoin="round" />
        <path d="M114 166 L128 168" stroke={GOLD_D} strokeWidth="3" strokeLinecap="round" />

        {/* orejas */}
        <circle cx="42" cy="98" r="16" fill={FUR_D} />
        <circle cx="42" cy="97" r="9" fill={SKIN} />
        <circle cx="158" cy="98" r="16" fill={FUR_D} />
        <circle cx="158" cy="97" r="9" fill={SKIN} />

        {/* cabeza con borde de sombra */}
        <circle cx="100" cy="92" r="58" fill={FUR_D} />
        <circle cx="100" cy="89" r="56" fill={FUR} />

        {/* cresta blanca con mechones */}
        <path d="M78 44 L84 22 L93 40 L100 17 L107 40 L116 22 L122 44 Z" fill={CREAM} stroke={CREAM} strokeWidth="6" strokeLinejoin="round" />
        <ellipse cx="100" cy="58" rx="44" ry="23" fill={CREAM} />
        <circle cx="66" cy="68" r="14" fill={CREAM} />
        <circle cx="134" cy="68" r="14" fill={CREAM} />

        {/* máscara de la cara */}
        <ellipse cx="100" cy="106" rx="42" ry="35" fill={SKIN} />
        <ellipse cx="100" cy="113" rx="6.5" ry="4.5" fill={INK} />

        <Eyes mood={mood} />
        <Brows mood={mood} />
        <Mouth mood={mood} />
        {blush && (
          <>
            <ellipse cx="68" cy="118" rx="9" ry="5.5" fill={BLUSH} opacity=".75" />
            <ellipse cx="132" cy="118" rx="9" ry="5.5" fill={BLUSH} opacity=".75" />
          </>
        )}

        {think && (
          <>
            <path d="M136 160 Q158 150 132 138" fill="none" stroke={FUR} strokeWidth="17" strokeLinecap="round" />
            <circle cx="130" cy="136" r="10" fill={SKIN} />
          </>
        )}
      </g>

      {mood === 'worried' && <path d="M158 62 Q166 76 158 84 Q150 76 158 62 Z" fill="#7FB8FF" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />}
      {think && (
        <g fill="#A9B4FF">
          <circle cx="156" cy="50" r="3.5" />
          <circle cx="166" cy="36" r="5" />
          <circle cx="180" cy="18" r="7" />
        </g>
      )}
      {mood === 'sleeping' && (
        <g fill="#A9B4FF" fontFamily="system-ui, sans-serif" fontWeight="800">
          <text x="152" y="52" fontSize="26" className={animate ? 'titi-z' : undefined}>
            Z
          </text>
          <text x="172" y="28" fontSize="17" className={animate ? 'titi-z' : undefined} style={{ animationDelay: '.6s' }}>
            z
          </text>
        </g>
      )}
    </svg>
  )
}
