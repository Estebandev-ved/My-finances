import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { CharacterName } from './Character'
import { Glyph } from './Glyph'
import { Titi, type TitiMood } from './Titi'

/** Piezas para armar escenas con los personajes recortados (public/characters/cutout). Todo es SVG + CSS. */

export const cutout = (name: CharacterName) => `/characters/cutout/${name}.svg`

const ALT: Record<CharacterName, string> = {
  rufo: 'Tití, el mono tití',
  granizo: 'Granizo, el vaso de granizado',
  brownie: 'Brownie, el chocolate',
  'don-preston': 'Don Prestón, la moneda',
  'cerdito-meta': 'Cerdito Meta, la alcancía',
}

/** Personaje sin su tarjeta crema, con un halo detrás para que se vea bien en modo oscuro. */
export function Cutout({ name, className = 'w-36', halo = true, mood = 'neutral' }: { name: CharacterName; className?: string; halo?: boolean; mood?: TitiMood }) {
  return (
    <span className="relative inline-block">
      {halo && <span className="sc-spot pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[130%] -translate-x-1/2 -translate-y-1/2 rounded-full" aria-hidden="true" />}
      {name === 'rufo' ? <Titi mood={mood} size="auto" className={`relative block ${className}`} /> : <img src={cutout(name)} alt={ALT[name]} draggable={false} className={`relative block h-auto ${className}`} />}
    </span>
  )
}

export function Coin({ size = 22, off = false, style, className = '' }: { size?: number; off?: boolean; style?: CSSProperties; className?: string }) {
  return (
    <span className={`sc-coin ${off ? 'off' : ''} ${className}`} style={{ width: size, height: size, fontSize: size * 0.5, ...style }} aria-hidden="true">
      $
    </span>
  )
}

/** Las etapas de "Mi mundo" (banca, carpa, casa, edificio, torre) pasando de derecha a izquierda. */
export function Skyline() {
  const ink = { stroke: '#23324a', strokeWidth: 3, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 900 120" className="sc-slide h-28 w-[200%]" aria-hidden="true">
      {[0, 450].map((o) => (
        <g key={o} transform={`translate(${o} 0)`}>
          <g {...ink}>
            <rect x="20" y="84" width="60" height="8" fill="#C9854A" />
            <rect x="26" y="70" width="48" height="8" fill="#C9854A" />
            <path d="M30 92v16M70 92v16" fill="none" />
          </g>
          <path d="M120 108 L155 56 L190 108 Z" fill="#3a78d6" {...ink} />
          <path d="M155 56 L155 108" fill="none" {...ink} strokeWidth={3} />
          <g {...ink}>
            <rect x="230" y="70" width="70" height="38" fill="#f2f6fb" />
            <path d="M222 72 L265 38 L308 72 Z" fill="#3a78d6" />
            <rect x="256" y="86" width="16" height="22" fill="#C9854A" />
          </g>
          <g {...ink}>
            <rect x="340" y="30" width="48" height="78" fill="#7C8CA8" />
            {[44, 62, 80].map((y) => (
              <g key={y}>
                <rect x="348" y={y} width="10" height="10" fill="#e8b04a" strokeWidth={3} />
                <rect x="368" y={y} width="10" height="10" fill="#e8b04a" strokeWidth={3} />
              </g>
            ))}
          </g>
          <g {...ink}>
            <rect x="410" y="48" width="26" height="60" fill="#e8b04a" />
            <path d="M406 50 L423 14 L440 50 Z" fill="#e8b04a" />
          </g>
        </g>
      ))}
    </svg>
  )
}

const CONFETTI: [string, string, string, string][] = [
  ['-90px', '-70px', '200deg', '#e8b04a'],
  ['80px', '-80px', '-160deg', '#3a78d6'],
  ['-60px', '-110px', '120deg', '#2fae7d'],
  ['100px', '-30px', '-240deg', '#e8b04a'],
  ['-110px', '-20px', '180deg', '#3a78d6'],
  ['20px', '-120px', '90deg', '#2fae7d'],
]

/** Sello de éxito: se estampa, el chulo se dibuja y sale confeti. */
export function SuccessStamp({ title, detail, tone = 'income' }: { title: string; detail?: string; tone?: 'income' | 'expense' }) {
  return (
    <div className="relative flex flex-col items-center" role="status">
      {CONFETTI.map(([x, y, r, c], i) => (
        <span key={i} className="sc-confetti absolute left-1/2 top-12 size-3 rounded-sm border border-[#23324a]/40" style={{ background: c, '--x': x, '--y': y, '--r': r, '--d': `${0.35 + i * 0.03}s` } as CSSProperties} aria-hidden="true" />
      ))}
      <div className="sc-pop">
        <svg width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
          <circle cx="52" cy="52" r="44" fill="#2fae7d" stroke="#23324a" strokeWidth="3.5" />
          <circle cx="52" cy="52" r="34" fill="none" stroke="#23324a" strokeWidth="2" strokeDasharray="4 6" opacity=".5" />
          <path className="sc-draw" d="M30 54 L46 70 L76 36" fill="none" stroke="#23324a" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <p className="rise mt-3 font-display text-2xl font-bold" style={{ animationDelay: '.4s' }}>
        {title}
      </p>
      {detail && (
        <p className={`tabular rise text-lg font-semibold ${tone === 'expense' ? 'text-expense' : 'text-income'}`} style={{ animationDelay: '.5s' }}>
          {detail}
        </p>
      )}
    </div>
  )
}

/** Pantalla vacía con personaje: dice qué va a pasar aquí y qué hacer. */
export function EmptyState({
  who = 'don-preston',
  mood = 'neutral',
  bubble,
  title,
  text,
  action,
}: {
  who?: CharacterName
  mood?: TitiMood
  bubble?: string
  title: string
  text: ReactNode
  action?: { label: string; to?: string; onClick?: () => void }
}) {
  const btn = 'mt-4 inline-block rounded-2xl border-[3px] border-[#23324a] bg-brand px-5 py-2.5 font-display text-sm font-bold text-white shadow-[3px_3px_0_#23324a] transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none'
  return (
    <div className="rise flex flex-col items-center rounded-3xl border-2 border-dashed border-line bg-surface px-5 py-6 text-center">
      <div className="relative">
        <span className="sc-wiggle absolute -left-5 top-6 text-2xl" aria-hidden="true">
          <Glyph k="✨" size={22} />
        </span>
        <div className="sc-hop-slow">
          <Cutout name={who} mood={mood} className="w-32" />
        </div>
        {bubble && <div className="absolute -right-[6.5rem] top-2 w-28 rounded-2xl rounded-bl-sm border-[3px] border-[#23324a] bg-[#f2f6fb] px-2.5 py-2 text-left text-xs font-semibold leading-tight text-[#23324a] shadow-[3px_3px_0_#23324a]">{bubble}</div>}
      </div>
      <h3 className="mt-3 font-display text-lg font-bold">{title}</h3>
      <p className="mt-1 max-w-[17rem] text-xs text-muted">{text}</p>
      {action &&
        (action.to ? (
          <Link to={action.to} className={btn}>
            {action.label}
          </Link>
        ) : (
          <button onClick={action.onClick} className={btn}>
            {action.label}
          </button>
        ))}
    </div>
  )
}
