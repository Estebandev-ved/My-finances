import { Titi, type TitiMood } from './Titi'

/** 'rufo' es el nombre interno de la guía de la app: ahora es Tití (mono tití). Los demás se generan con `scripts/make-characters.py` (mismo estilo que Tití). */
export type CharacterName = 'rufo' | 'granizo' | 'brownie' | 'don-preston' | 'cerdito-meta'

const ALT: Record<CharacterName, string> = {
  rufo: 'Tití, el mono tití',
  granizo: 'Granizo, el vaso de granizado',
  brownie: 'Brownie, el chocolate',
  'don-preston': 'Don Prestón, la moneda',
  'cerdito-meta': 'Cerdito Meta, la alcancía',
}

/** Personaje completo en su tarjeta (los SVG ya traen fondo y animaciones; Tití se dibuja sobre un fondo suave). */
export function Character({ name, className = '', mood = 'neutral' }: { name: CharacterName; className?: string; mood?: TitiMood }) {
  if (name === 'rufo')
    return (
      <span className={`block aspect-square overflow-hidden bg-elevated ${className}`}>
        <Titi mood={mood} size="100%" />
      </span>
    )
  return <img src={`/characters/${name}.svg`} alt={ALT[name]} className={`block h-auto ${className}`} draggable={false} />
}

/** Dónde está la cara de cada personaje en su ilustración de 300×420: altura (0 a 1) y ancho de la imagen (en % del círculo). */
const FACE: Record<CharacterName, { y: number; w: number }> = {
  rufo: { y: 0.28, w: 230 },
  granizo: { y: 0.52, w: 175 },
  brownie: { y: 0.57, w: 165 },
  'don-preston': { y: 0.4, w: 140 },
  'cerdito-meta': { y: 0.55, w: 150 },
}

/** Recorte circular de la cara del personaje, para cabeceras y burbujas. */
export function Avatar({ name, size = 48, mood = 'neutral' }: { name: CharacterName; size?: number; mood?: TitiMood }) {
  if (name === 'rufo')
    return (
      <span className="relative block shrink-0 overflow-hidden rounded-full border-2 border-line bg-elevated" style={{ width: size, height: size }}>
        <Titi mood={mood} size="100%" face />
      </span>
    )
  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-full border-2 border-line bg-cream"
      style={{ width: size, height: size }}
    >
      <img
        src={`/characters/${name}.svg`}
        alt={ALT[name]}
        draggable={false}
        className="absolute left-1/2 max-w-none -translate-x-1/2"
        style={{ width: `${FACE[name].w}%`, top: `${50 - FACE[name].y * FACE[name].w * 1.4}%` }}
      />
    </span>
  )
}

/** Burbuja de diálogo de un personaje. */
export function SpeechBubble({ name, children, mood = 'neutral' }: { name: CharacterName; children: React.ReactNode; mood?: TitiMood }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-brand/30 bg-bubble p-3.5">
      <Avatar name={name} size={46} mood={mood} />
      <p className="text-sm leading-snug text-ink/90">{children}</p>
    </div>
  )
}
