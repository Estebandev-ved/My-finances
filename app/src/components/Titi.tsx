/**
 * Tití, la mascota de Myfinance (mono tití cabeciblanco de Colombia). Dibujado en SVG plano y redondeado, con la paleta
 * de la app. Cada ánimo sirve para un momento real (ver docs/estilo-titi.md). Parpadea, mueve la cola y respira; todo
 * se apaga con "reducir movimiento".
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

const INK = '#16201f'
const FUR = '#7A5B4A'
const SKIN = '#EBCDAA'
const CREAM = '#F6F1E7'
const GOLD = '#E3B341'
const BLUSH = '#F28B7A'

const CONFETTI: [number, number, string][] = [
  [30, 40, GOLD],
  [168, 36, '#5FD3A5'],
  [20, 78, BLUSH],
  [178, 72, GOLD],
  [46, 20, '#5FD3A5'],
  [150, 18, BLUSH],
]

function Eyes({ mood, y }: { mood: TitiMood; y: number }) {
  const xs = [83, 117]
  if (mood === 'happy' || mood === 'celebrate')
    return (
      <>
        {xs.map((x) => (
          <path key={x} d={`M${x - 7} ${y + 3} Q${x} ${y - 8} ${x + 7} ${y + 3}`} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        ))}
      </>
    )
  if (mood === 'sleeping')
    return (
      <>
        {xs.map((x) => (
          <path key={x} d={`M${x - 7} ${y} Q${x} ${y + 8} ${x + 7} ${y}`} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        ))}
      </>
    )
  if (mood === 'surprised')
    return (
      <g className="titi-eyes">
        {xs.map((x) => (
          <g key={x}>
            <circle cx={x} cy={y} r="9" fill="#fff" stroke={INK} strokeWidth="3" />
            <circle cx={x} cy={y} r="4" fill={INK} />
          </g>
        ))}
      </g>
    )
  const shift = mood === 'thinking' ? { dx: 2.5, dy: -2.5 } : { dx: 0, dy: 0 }
  return (
    <g className="titi-eyes">
      {xs.map((x) => (
        <g key={x}>
          <circle cx={x + shift.dx} cy={y + shift.dy} r="6" fill={INK} />
          <circle cx={x + shift.dx + 2} cy={y + shift.dy - 2} r="2" fill="#fff" />
        </g>
      ))}
    </g>
  )
}

function Brows({ mood, y }: { mood: TitiMood; y: number }) {
  if (mood === 'worried')
    return (
      <>
        <path d={`M72 ${y - 11} L90 ${y - 16}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path d={`M128 ${y - 11} L110 ${y - 16}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      </>
    )
  if (mood === 'thinking')
    return (
      <>
        <path d={`M73 ${y - 14} L91 ${y - 13}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path d={`M109 ${y - 12} L127 ${y - 16}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      </>
    )
  if (mood === 'surprised')
    return (
      <>
        <path d={`M72 ${y - 17} Q83 ${y - 24} 94 ${y - 17}`} fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path d={`M106 ${y - 17} Q117 ${y - 24} 128 ${y - 17}`} fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      </>
    )
  return null
}

function Mouth({ mood }: { mood: TitiMood }) {
  const stroke = { fill: 'none', stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round' as const }
  switch (mood) {
    case 'happy':
      return <path d="M88 104 Q100 122 112 104 Z" fill="#5B2A2A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    case 'celebrate':
      return (
        <>
          <path d="M84 102 Q100 128 116 102 Z" fill="#5B2A2A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M92 114 Q100 120 108 114" fill="none" stroke={BLUSH} strokeWidth="4" strokeLinecap="round" />
        </>
      )
    case 'worried':
      return <path d="M91 112 Q100 103 109 112" {...stroke} />
    case 'thinking':
      return <path d="M92 108 Q100 107 108 110" {...stroke} />
    case 'sleeping':
      return <path d="M94 107 Q100 112 106 107" {...stroke} />
    case 'surprised':
      return <ellipse cx="100" cy="110" rx="6" ry="8" fill="#5B2A2A" stroke={INK} strokeWidth="3" />
    default:
      return <path d="M90 106 Q100 115 110 106" {...stroke} />
  }
}

/**
 * `size`: píxeles, un texto de CSS ("100%") o "auto" para que lo decida la clase (ej. `w-32`).
 * `face`: solo la cabeza, para fotos de perfil redondas.
 */
export function Titi({ mood = 'neutral', size = 120, animate = true, face = false, className = '', label }: { mood?: TitiMood; size?: number | string; animate?: boolean; face?: boolean; className?: string; label?: string }) {
  const eyeY = 88
  const cheers = mood === 'celebrate'
  const think = mood === 'thinking'
  const blush = mood === 'happy' || cheers
  const dims = size === 'auto' ? { className: `h-auto ${className}` } : { width: size, height: size, className }
  return (
    <svg {...dims} viewBox={face ? '44 26 112 112' : '0 0 200 200'} role="img" aria-label={label ?? `Tití, ${TITI_MOODS.find((m) => m.id === mood)?.label.toLowerCase()}`}>
      <ellipse cx="100" cy="190" rx="54" ry="7" fill="#000" opacity=".12" />
      {cheers && CONFETTI.map(([x, y, c]) => <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8" rx="2" fill={c} transform={`rotate(${(x + y) % 70} ${x + 4} ${y + 4})`} />)}

      <g className={animate ? 'titi-tail' : undefined}>
        <path d="M138 164 Q182 154 172 120 Q168 102 150 108" fill="none" stroke={FUR} strokeWidth="15" strokeLinecap="round" />
      </g>

      <g className={animate ? 'titi-body' : undefined}>
        <ellipse cx="100" cy="152" rx="42" ry="35" fill={FUR} />
        <ellipse cx="100" cy="158" rx="25" ry="23" fill={SKIN} />

        {cheers ? (
          <>
            <path d="M64 142 Q36 140 34 108" fill="none" stroke={FUR} strokeWidth="15" strokeLinecap="round" />
            <path d="M136 142 Q164 140 166 108" fill="none" stroke={FUR} strokeWidth="15" strokeLinecap="round" />
            <circle cx="34" cy="104" r="10" fill={SKIN} />
            <circle cx="166" cy="104" r="10" fill={SKIN} />
          </>
        ) : (
          <>
            <circle cx="66" cy="154" r="10" fill={SKIN} />
            {!think && <circle cx="134" cy="154" r="10" fill={SKIN} />}
          </>
        )}

        <circle cx="55" cy="90" r="12" fill={FUR} />
        <circle cx="55" cy="90" r="6" fill={SKIN} />
        <circle cx="145" cy="90" r="12" fill={FUR} />
        <circle cx="145" cy="90" r="6" fill={SKIN} />
        <circle cx="100" cy="84" r="46" fill={FUR} />
        <ellipse cx="100" cy="52" rx="38" ry="19" fill={CREAM} />
        <circle cx="72" cy="58" r="11" fill={CREAM} />
        <circle cx="128" cy="58" r="11" fill={CREAM} />
        <ellipse cx="100" cy="96" rx="31" ry="27" fill={SKIN} />
        <ellipse cx="100" cy="129" rx="35" ry="8" fill={GOLD} />

        <Eyes mood={mood} y={eyeY} />
        <Brows mood={mood} y={eyeY} />
        <Mouth mood={mood} />
        {blush && (
          <>
            <ellipse cx="70" cy="102" rx="7" ry="4" fill={BLUSH} opacity=".7" />
            <ellipse cx="130" cy="102" rx="7" ry="4" fill={BLUSH} opacity=".7" />
          </>
        )}

        {think && (
          <>
            <path d="M134 156 Q152 138 124 118" fill="none" stroke={FUR} strokeWidth="15" strokeLinecap="round" />
            <circle cx="122" cy="117" r="9" fill={SKIN} />
          </>
        )}
      </g>

      {mood === 'sleeping' && (
        <g fill="#7A8F8A" fontFamily="system-ui, sans-serif" fontWeight="700">
          <text x="150" y="52" fontSize="24" className={animate ? 'titi-z' : undefined}>
            Z
          </text>
          <text x="168" y="30" fontSize="16" className={animate ? 'titi-z' : undefined} style={{ animationDelay: '.6s' }}>
            z
          </text>
        </g>
      )}
    </svg>
  )
}
