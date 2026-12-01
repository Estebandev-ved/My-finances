import { useEffect, useRef, type ReactNode } from 'react'
import { ROOF_FREE } from '../lib/game'
import type { Extra } from '../lib/world'
import type { Neighbor, Season, Weather } from '../lib/worldLife'
import type { VisitKind } from '../lib/worldVisit'

const INK = '#23324a'
const line = { stroke: INK, strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** Color de techo por defecto y los que se pueden elegir. */
export const ROOF_DEFAULT = '#c4553d'
export const ROOF_COLORS = ROOF_FREE
/** Colores especiales: se compran con monedas de Tití. */
export const ROOF_SPECIAL = ['#8e5bd6', '#d6568f', '#16a34a', '#0f172a']

/** ¿Es de noche? Entre las 6 p. m. y las 6 a. m. el mundo se ve de noche, con las ventanas encendidas. */
export const isNightNow = () => {
  const h = new Date().getHours()
  return h >= 18 || h < 6
}

/* ───────── Cielo y suelo: capas con luz y profundidad ───────── */

function Sky({ night, weather }: { night: boolean; weather: Weather }) {
  const cloudy = weather === 'cloudy'
  return (
    <>
      <defs>
        <linearGradient id="w-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#0f1a33' : cloudy ? '#b9c9d3' : '#7fb8e0'} />
          <stop offset="0.7" stopColor={night ? '#1d2c52' : cloudy ? '#dbe2e3' : '#cfe6f5'} />
          <stop offset="1" stopColor={night ? '#2a3c68' : cloudy ? '#e8eef2' : '#eaf4fb'} />
        </linearGradient>
        <radialGradient id="w-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={night ? '#fff6c9' : '#fff3b0'} stopOpacity="0.95" />
          <stop offset="1" stopColor={night ? '#fff6c9' : '#f6d77a'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="w-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#2a7350' : '#58c07f'} />
          <stop offset="1" stopColor={night ? '#174a33' : '#2f8f5b'} />
        </linearGradient>
        <linearGradient id="w-hill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#3b3a72' : '#bfe3c4'} />
          <stop offset="1" stopColor={night ? '#2a2552' : '#a2d4ac'} />
        </linearGradient>
        <linearGradient id="w-hill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#2c5a55' : '#7fc596'} />
          <stop offset="1" stopColor={night ? '#1d4640' : '#5eaa7b'} />
        </linearGradient>
        <linearGradient id="w-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf3df" />
          <stop offset="1" stopColor="#e9dcbd" />
        </linearGradient>
      </defs>
      <rect width="360" height="240" fill="url(#w-sky)" />
      {night ? (
        <>
          <circle cx="300" cy="44" r="46" fill="url(#w-sun)" />
          <circle cx="300" cy="44" r="16" fill="#f7efd0" {...line} />
          <circle cx="308" cy="40" r="14" fill="#2d2a57" />
          {[
            [40, 40],
            [96, 22],
            [150, 56],
            [214, 28],
            [260, 70],
            [330, 96],
            [60, 90],
          ].map(([x, y], i) => (
            <circle key={i} className="w-twinkle" style={{ animationDelay: `${i * 0.37}s` }} cx={x} cy={y} r="1.8" fill="#fff6c9" />
          ))}
        </>
      ) : (
        <>
          <circle cx="302" cy="46" r="52" fill="url(#w-sun)" opacity={cloudy ? 0.5 : 1} />
          <circle cx="302" cy="46" r="19" fill="#f6d77a" {...line} opacity={cloudy ? 0.85 : 1} />
        </>
      )}
      <g className="w-par w-par-far">
        <g fill={night ? '#4a4580' : '#fff'} {...line} strokeWidth={2} opacity={night ? 0.5 : 0.95}>
          <path d="M40 60 q0-14 16-14 q6-12 22-6 q16-2 16 12 q10 2 8 12 h-62 q-6-2 0-4z" className="w-drift" />
          {cloudy && <path d="M210 40 q0-12 14-12 q6-10 20-5 q14-1 14 10 q9 2 7 10 h-55 q-5-2 0-3z" className="w-drift" style={{ animationDelay: '-3s' }} />}
          {cloudy && <path d="M130 84 q0-10 12-10 q5-9 17-4 q12 0 12 9 q8 1 6 9 h-47 q-4-2 0-4z" className="w-drift" style={{ animationDelay: '-5s' }} />}
        </g>
      </g>
      <g className="w-par w-par-mid">
        <path d="M0 168 q50-44 110-18 t110-6 t140 12 v80 h-360z" fill="url(#w-hill1)" />
      </g>
      <g className="w-par w-par-near">
        <path d="M0 184 q60-36 120-10 t120-4 t120 14 v52 h-360z" fill="url(#w-hill2)" />
      </g>
    </>
  )
}

function Ground({ night }: { night: boolean }) {
  return (
    <>
      <ellipse cx="180" cy="200" rx="120" ry="6" fill="#000" opacity={night ? 0.28 : 0.16} />
      <rect y="196" width="360" height="44" fill="url(#w-grass)" stroke={INK} strokeWidth={2.5} />
      <path d="M0 214 h360" stroke={INK} strokeWidth={1.2} opacity=".2" />
      {[24, 70, 130, 232, 284, 330].map((x, i) => (
        <path key={x} d={`M${x} ${226 + (i % 2) * 6} q-2-8 -5-10 M${x} ${226 + (i % 2) * 6} q1-9 4-11`} stroke={night ? '#2f9a6a' : '#7fd69c'} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      ))}
      <path d="M140 240 q30-30 60-44 h36 q-34 14-52 44z" fill="#d9b98a" opacity={night ? 0.55 : 1} />
    </>
  )
}

const Win = ({ x, y, w = 18, h = 18, night }: { x: number; y: number; w?: number; h?: number; night: boolean }) => (
  <g>
    {night && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="8" fill="#ffd34d" opacity=".22" />}
    <rect x={x} y={y} width={w} height={h} rx="2" fill={night ? '#ffd34d' : '#9fd3e6'} {...line} />
    <path d={`M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}`} stroke={INK} strokeWidth={1.6} />
    {!night && <path d={`M${x + 3} ${y + h - 4} l5-8`} stroke="#fff" strokeWidth={1.6} opacity=".7" strokeLinecap="round" />}
  </g>
)

const Tree = ({ x, s = 1 }: { x: number; s?: number }) => (
  <g transform={`translate(${x} 196) scale(${s})`}>
    <ellipse cx="2" cy="1" rx="18" ry="4" fill="#000" opacity=".16" />
    <rect x="-5" y="-40" width="10" height="40" fill="#8a5a2b" {...line} />
    <circle cx="0" cy="-52" r="24" fill="#2f8f5b" {...line} />
    <circle cx="-12" cy="-44" r="14" fill="#3fa66a" stroke="none" />
    <circle cx="8" cy="-60" r="9" fill="#58c07f" stroke="none" opacity=".7" />
  </g>
)

function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#f3efe6" stroke={INK} strokeWidth={1.6}>
      {[0, 1, 2].map((i) => (
        <circle key={i} className="w-smoke" style={{ animationDelay: `${i * 0.9}s` }} cx={x} cy={y} r={5 + i} />
      ))}
    </g>
  )
}

/* ───────── Etapas ───────── */

function Bench({ night }: { night: boolean }) {
  return (
    <g>
      <Tree x={64} />
      <rect x="138" y="158" width="72" height="9" rx="2" fill="#b5651d" {...line} />
      <rect x="134" y="174" width="80" height="9" rx="2" fill="#c9792a" {...line} />
      <path d="M144 183 v13 M204 183 v13 M146 167 v7 M202 167 v7" {...line} />
      <rect x="262" y="126" width="6" height="70" fill="#3a3a44" {...line} />
      <circle cx="265" cy="122" r="10" fill={night ? '#ffe27a' : '#f4e9d1'} {...line} />
      {night && <circle cx="265" cy="122" r="26" fill="#ffe27a" opacity=".25" />}
    </g>
  )
}

function Tent({ roof }: { roof: string }) {
  return (
    <g>
      <polygon points="104,196 170,112 236,196" fill="#e8a23a" {...line} />
      <polygon points="170,196 170,148 196,196" fill="#7a3b12" {...line} />
      <path d="M170 112 v-14 l14 6 -14 6" fill={roof} {...line} />
      <g transform="translate(274 190)">
        <path d="M-14 4 l28-6 M-14 -2 l28 6" {...line} />
        <path className="w-flame" d="M0 -4 q-10-10 -2-24 q2 8 8 10 q8 4 -6 18z" fill="#ff7a1a" {...line} />
        <path className="w-flame" style={{ animationDelay: '.2s' }} d="M0 -4 q-4-6 0-12 q4 6 0 12z" fill="#ffd34d" stroke="none" />
      </g>
      <Tree x={50} s={0.8} />
    </g>
  )
}

function House({ night, roof, big = false, car = false, fence = false, garden = false, solar = false }: { night: boolean; roof: string; big?: boolean; car?: boolean; fence?: boolean; garden?: boolean; solar?: boolean }) {
  const w = big ? 150 : 104
  const x = 180 - w / 2 - (car ? 22 : 0)
  const top = big ? 112 : 132
  return (
    <g>
      <rect x={x} y={top} width={w} height={196 - top} fill="url(#w-wall)" {...line} />
      <rect x={x + w - 10} y={top} width="10" height={196 - top} fill="#000" opacity=".07" />
      <polygon points={`${x - 10},${top} ${x + w + 10},${top} ${x + w / 2},${top - (big ? 44 : 36)}`} fill={roof} {...line} />
      <path d={`M${x - 6} ${top - 3} h${w + 12}`} stroke="#000" strokeWidth={3} opacity=".12" />
      {solar && (
        <g transform={`translate(${x + w / 2 - 22} ${top - 30})`}>
          <polygon points="0,16 44,16 36,2 8,2" fill="#3a78c8" {...line} strokeWidth={2} />
          <path d="M14 2 l-3 14 M26 2 l3 14" stroke="#cfe4ff" strokeWidth={1.4} />
        </g>
      )}
      <rect x={x + w - 28} y={top - 24} width="12" height="22" fill="#a14a2a" {...line} />
      <Smoke x={x + w - 22} y={top - 28} />
      <rect x={x + w / 2 - 9} y={166} width="18" height="30" rx="2" fill="#7a3b12" {...line} />
      <circle cx={x + w / 2 + 5} cy="182" r="1.8" fill="#ffd34d" />
      {night && <path d={`M${x + w / 2 - 9} 196 l-6 14 h30 l-6 -14z`} fill="#ffd34d" opacity=".18" />}
      <Win x={x + 12} y={top + 14} night={night} />
      <Win x={x + w - 30} y={top + 14} night={night} />
      {big && <Win x={x + w / 2 - 9} y={top + 14} night={night} />}
      {car && (
        <g>
          <rect x={x + w + 6} y="150" width="46" height="46" fill="#d8d0bf" {...line} />
          <rect x={x + w + 12} y="162" width="34" height="34" fill="#46464f" {...line} />
          <g transform={`translate(${x + w + 60} 196)`}>
            <path d="M0 -4 h58 v-14 q0-4-4-4 h-8 l-8-12 h-22 l-8 12 h-8 q-4 0-4 4z" fill="#3a78c8" {...line} />
            <path d="M16 -22 l6-10 h14 l6 10z" fill="#bfe6f2" {...line} strokeWidth={2} />
            <circle cx="14" cy="-2" r="7" fill="#2b2b33" {...line} />
            <circle cx="46" cy="-2" r="7" fill="#2b2b33" {...line} />
          </g>
        </g>
      )}
      {fence && (
        <g {...line} strokeWidth={2}>
          {[...Array(6)].map((_, i) => (
            <path key={`l${i}`} d={`M${x - 70 + i * 11} 196 v-16 l4-4 4 4 v16`} fill="#fff" />
          ))}
          {[...Array(6)].map((_, i) => (
            <path key={`r${i}`} d={`M${x + w + 14 + i * 11} 196 v-16 l4-4 4 4 v16`} fill="#fff" />
          ))}
        </g>
      )}
      {garden && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <path d={`M${x - 54 + i * 14} 196 v-9`} stroke="#2f8f5b" strokeWidth={2} />
              <circle cx={x - 54 + i * 14} cy="184" r="4" fill={['#ff8a6b', '#ffd34d', '#ff9ec4', '#fff', '#ff7a1a'][i]} stroke={INK} strokeWidth={1.4} />
            </g>
          ))}
          <Tree x={x - 84} s={0.9} />
        </g>
      )}
      {!garden && <Tree x={x - 40} s={0.75} />}
      {!car && !fence && (
        <g transform={`translate(${x + w + 36} 196)`}>
          <rect x="-2" y="-28" width="4" height="28" fill="#8a5a2b" {...line} />
          <rect x="-12" y="-38" width="24" height="14" rx="2" fill="#3a78c8" {...line} />
        </g>
      )}
    </g>
  )
}

function Building({ night, roof }: { night: boolean; roof: string }) {
  const lit = (r: number, c: number) => night && (r * 3 + c * 5) % 4 !== 0
  return (
    <g>
      <g opacity=".9">
        <rect x="40" y="150" width="50" height="46" fill="url(#w-wall)" {...line} />
        <polygon points="36,150 94,150 65,126" fill={roof} {...line} />
        <rect x="270" y="146" width="56" height="50" fill="url(#w-wall)" {...line} />
        <polygon points="266,146 330,146 298,120" fill={roof} {...line} />
      </g>
      <rect x="118" y="62" width="124" height="134" fill="url(#w-wall)" {...line} />
      <rect x="112" y="54" width="136" height="12" fill={roof} {...line} />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${r}${c}`} className={lit(r, c) ? 'w-twinkle' : ''} style={{ animationDelay: `${(r + c) * 0.5}s` }} x={128 + c * 28} y={76 + r * 26} width="18" height="16" rx="2" fill={lit(r, c) ? '#ffd34d' : night ? '#3b3763' : '#9fd3e6'} {...line} strokeWidth={2} />
        )),
      )}
      <rect x="164" y="170" width="32" height="26" rx="3" fill="#7a3b12" {...line} />
      <path d="M158 170 h44 l-4-10 h-36z" fill={roof} {...line} />
      <g>
        <path d="M180 54 v-40" {...line} />
        <path className="w-sway" d="M180 14 h30 l-8 8 8 8 h-30z" fill={roof} {...line} />
      </g>
      <g transform="translate(130 54)">
        <circle cx="0" cy="-6" r="7" fill="#2f8f5b" {...line} strokeWidth={2} />
        <circle cx="12" cy="-8" r="6" fill="#3fa66a" {...line} strokeWidth={2} />
      </g>
      <Tree x={92} s={0.8} />
      <Tree x={268} s={0.8} />
    </g>
  )
}

const Burst = ({ cx, cy, color, delay }: { cx: number; cy: number; color: string; delay: number }) => (
  <g className="w-burst" style={{ animationDelay: `${delay}s`, transformOrigin: `${cx}px ${cy}px` }} stroke={color} strokeWidth={2.4} strokeLinecap="round">
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <path key={a} d="M0 -6 v-8" transform={`translate(${cx} ${cy}) rotate(${a})`} />
    ))}
    <circle cx={cx} cy={cy} r="2.5" fill={color} stroke="none" />
  </g>
)

function Tower({ night, roof }: { night: boolean; roof: string }) {
  return (
    <g>
      <Burst cx={100} cy={40} color="#ff8a6b" delay={0} />
      <Burst cx={300} cy={52} color="#ffd34d" delay={0.9} />
      <Burst cx={248} cy={96} color="#7fe0bf" delay={1.7} />
      <g opacity=".9">
        <rect x="52" y="120" width="40" height="76" fill="url(#w-wall)" {...line} />
        <rect x="270" y="110" width="44" height="86" fill="url(#w-wall)" {...line} />
      </g>
      <rect x="132" y="92" width="96" height="104" fill="url(#w-wall)" {...line} />
      <rect x="146" y="58" width="68" height="40" fill="url(#w-wall)" {...line} />
      <path d="M142 58 q38-52 76 0z" fill="#ffd34d" {...line} />
      <circle cx="180" cy="24" r="5" fill={roof} {...line} />
      <path d="M180 29 v8" {...line} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect key={`${r}${c}`} className={night ? 'w-twinkle' : ''} style={{ animationDelay: `${(r + c) * 0.45}s` }} x={142 + c * 28} y={104 + r * 26} width="18" height="16" rx="2" fill={night ? '#ffd34d' : '#9fd3e6'} {...line} strokeWidth={2} />
        )),
      )}
      {[0, 1].map((c) => (
        <rect key={c} x={158 + c * 26} y={70} width="14" height="16" rx="7" fill={night ? '#ffd34d' : '#9fd3e6'} {...line} strokeWidth={2} />
      ))}
      <rect x="164" y="172" width="32" height="24" rx="3" fill="#7a3b12" {...line} />
      <g transform="translate(222 196)">
        {[0, 1, 2].map((i) => (
          <ellipse key={i} cx={i * 3} cy={-3 - i * 5} rx="11" ry="3.5" fill="#ffd34d" {...line} strokeWidth={2} />
        ))}
      </g>
      <Tree x={108} s={0.8} />
      <Tree x={254} s={0.8} />
    </g>
  )
}

/* ───────── Racha: un brasero que crece con tus días seguidos ───────── */

function StreakFire({ streak }: { streak: number }) {
  const size = streak >= 30 ? 1.5 : streak >= 7 ? 1.15 : streak >= 1 ? 0.8 : 0
  const gold = streak >= 30
  return (
    <g transform="translate(22 196)">
      <title>{streak > 0 ? `Racha de ${streak} días` : 'Anota hoy para encender tu brasero'}</title>
      <path d="M-11 0 l4 -12 h14 l4 12z" fill="#4a4550" {...line} strokeWidth={2} />
      {size === 0 ? (
        <path d="M-6 -13 q6 -6 12 0" stroke="#8a8590" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      ) : (
        <g transform={`translate(0 -12) scale(${size})`}>
          <path className="w-flame" d="M0 0 q-12-12 -3-30 q3 10 10 12 q10 5 -7 18z" fill={gold ? '#ffb400' : '#ff7a1a'} {...line} strokeWidth={2} />
          <path className="w-flame" style={{ animationDelay: '.25s' }} d="M0 0 q-5-8 0-15 q5 8 0 15z" fill={gold ? '#fff3b0' : '#ffd34d'} stroke="none" />
        </g>
      )}
      {gold && (
        <g fill="#ffd34d">
          <circle className="w-float" cx="-14" cy="-40" r="1.8" />
          <circle className="w-float" style={{ animationDelay: '-1s' }} cx="14" cy="-48" r="1.4" />
          <circle className="w-float" style={{ animationDelay: '-2s' }} cx="4" cy="-56" r="1.6" />
        </g>
      )}
    </g>
  )
}

/* ───────── Fechas especiales ───────── */

function SeasonDeco({ season, night }: { season: Season; night: boolean }) {
  if (!season) return null
  if (season === 'navidad') {
    return (
      <g>
        <path d="M-4 22 q90 34 184 6 t184 -6" stroke={INK} strokeWidth={2} fill="none" />
        {[10, 50, 92, 134, 178, 222, 264, 306, 346].map((x, i) => (
          <circle key={x} className="w-twinkle" style={{ animationDelay: `${(i % 4) * 0.4}s` }} cx={x} cy={24 + Math.sin(i * 0.9) * 8 + 10} r="3.4" fill={['#ff6b5a', '#ffd34d', '#5fd3a5', '#7aa8ff'][i % 4]} stroke={INK} strokeWidth={1} />
        ))}
        <g transform="translate(332 196)">
          <polygon points="0,-46 -14,-14 14,-14" fill="#2f8f5b" {...line} strokeWidth={2} />
          <polygon points="0,-34 -18,0 18,0" fill="#3fa66a" {...line} strokeWidth={2} />
          <polygon points="0,-52 2,-47 7,-47 3,-44 5,-39 0,-42 -5,-39 -3,-44 -7,-47 -2,-47" fill="#ffd34d" stroke="none" />
        </g>
      </g>
    )
  }
  if (season === 'julio20') {
    return (
      <g>
        <path d="M-4 28 q90 26 184 4 t184 -4" stroke={INK} strokeWidth={1.6} fill="none" />
        {Array.from({ length: 12 }).map((_, i) => {
          const x = 8 + i * 30
          return <polygon key={i} points={`${x},${30 + Math.sin(i) * 3} ${x + 18},${30 + Math.sin(i) * 3} ${x + 9},${48 + Math.sin(i) * 3}`} fill={['#ffd34d', '#2f5fb0', '#d9432f'][i % 3]} {...line} strokeWidth={1.4} />
        })}
      </g>
    )
  }
  return (
    <g fill="#ffd34d" stroke={INK} strokeWidth={1.4} opacity={night ? 0.95 : 1}>
      {[40, 110, 190, 250, 320].map((x, i) => (
        <circle key={x} className="w-coin" style={{ animationDelay: `${i * 0.55}s` }} cx={x} cy={20} r="5" />
      ))}
    </g>
  )
}

/* ───────── Objetos que se reclaman ───────── */

const slotX = (e?: Extra) => (e ? (e.slots[e.slot] ?? 0) : 0)

/** Objetos que van detrás de los edificios (cielo). */
function BackExtras({ extras, pop }: { extras: Extra[]; pop?: string }) {
  const on = (id: string) => extras.find((e) => e.id === id && e.unlocked)
  const rainbow = on('rainbow')
  const star = on('shootingstar')
  const lanterns = on('lanterns')
  return (
    <g>
      {rainbow && (
        <g transform={`translate(${slotX(rainbow)} 0)`}>
          <g className={pop === 'rainbow' ? 'w-pop' : ''} opacity=".85">
            {['#ff6b5a', '#ffb347', '#ffe066', '#7fe0bf', '#7aa8ff', '#b08cff'].map((c, i) => {
              const r = 130 - i * 5
              return <path key={c} d={`M${180 - r} 198 a${r} ${r} 0 0 1 ${2 * r} 0`} stroke={c} strokeWidth={5} fill="none" opacity={0.8} />
            })}
          </g>
        </g>
      )}
      {star && (
        <g transform={`translate(${slotX(star)} 0)`}>
          <g className={pop === 'shootingstar' ? 'w-pop' : ''}>
            <g className="w-shoot">
              <path d="M250 30 l-40 20" stroke="#fff6c9" strokeWidth={2.4} strokeLinecap="round" opacity=".7" />
              <polygon points="250,22 252.5,28 259,28 254,32 256,38 250,34.5 244,38 246,32 241,28 247.5,28" fill="#ffe066" {...line} strokeWidth={1.6} />
            </g>
          </g>
        </g>
      )}
      {lanterns && (
        <g transform={`translate(${20 + slotX(lanterns)} 78)`}>
          <g className={pop === 'lanterns' ? 'w-pop' : ''}>
            <path d="M0 0 q70 22 140 0" stroke={INK} strokeWidth={1.8} fill="none" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <g key={i} transform={`translate(${12 + i * 23} ${Math.sin((i / 5) * Math.PI) * 16 + 2})`}>
                <circle className="w-twinkle" style={{ animationDelay: `${i * 0.3}s` }} cx="0" cy="6" r="7" fill={['#ff6b5a', '#ffd34d', '#5fd3a5', '#7aa8ff', '#ff9ec4', '#ffb347'][i]} {...line} strokeWidth={1.6} />
                <path d="M0 -1 v-3" stroke={INK} strokeWidth={1.4} />
              </g>
            ))}
          </g>
        </g>
      )}
    </g>
  )
}

function Extras({ extras, pop }: { extras: Extra[]; pop?: string }) {
  const on = (id: string) => extras.find((e) => e.id === id && e.unlocked)
  const wrap = (id: string, baseX: number, baseY: number, children: ReactNode) => {
    const e = on(id)
    if (!e) return null
    return (
      <g key={id} transform={`translate(${baseX + slotX(e)} ${baseY})`}>
        <g className={pop === id ? 'w-pop' : ''}>{children}</g>
      </g>
    )
  }
  return (
    <g>
      {wrap(
        'garden',
        0,
        0,
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <path d={`M${14 + i * 12} 214 v-10`} stroke="#1f6b43" strokeWidth={2.2} />
              <circle className="w-sway" style={{ animationDelay: `${i * 0.2}s`, transformOrigin: `${14 + i * 12}px 204px` }} cx={14 + i * 12} cy="201" r="4.5" fill={['#ff8a6b', '#ffd34d', '#ff9ec4', '#fff', '#ff7a1a', '#b08cff'][i]} stroke={INK} strokeWidth={1.4} />
            </g>
          ))}
        </g>,
      )}
      {wrap(
        'fruit',
        310,
        196,
        <g>
          <ellipse cx="2" cy="1" rx="18" ry="4" fill="#000" opacity=".16" />
          <rect x="-5" y="-40" width="10" height="40" fill="#8a5a2b" {...line} />
          <circle cx="0" cy="-52" r="24" fill="#2f8f5b" {...line} />
          <circle cx="-12" cy="-44" r="14" fill="#3fa66a" stroke="none" />
          {[
            [-10, -58],
            [8, -50],
            [0, -66],
            [-14, -44],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#ff8a3d" stroke={INK} strokeWidth={1.4} />
          ))}
        </g>,
      )}
      {wrap(
        'fountain',
        120,
        196,
        <g>
          <ellipse cx="0" cy="2" rx="26" ry="6" fill="#000" opacity=".16" />
          <path d="M-24 0 q0 -12 24 -12 q24 0 24 12z" fill="#cfd6d8" {...line} />
          <rect x="-4" y="-34" width="8" height="24" fill="#cfd6d8" {...line} />
          <path d="M-14 -14 q14 -10 28 0" fill="#9fd3e6" {...line} strokeWidth={2} />
          <path className="w-drip" d="M0 -38 q-12 4 -14 16 M0 -38 q12 4 14 16" stroke="#7ec8e3" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </g>,
      )}
      {wrap(
        'piggy',
        112,
        230,
        <g transform="scale(0.85)">
          <ellipse cx="0" cy="-12" rx="17" ry="13" fill="#ff9ec4" {...line} />
          <circle cx="15" cy="-14" r="7" fill="#ff8ab6" {...line} />
          <circle cx="18" cy="-15" r="1.6" fill={INK} />
          <path d="M-6 -24 q0-8 5-8 q4 2 3 8z" fill="#ff8ab6" {...line} strokeWidth={2} />
          <path d="M-9 -2 v4 M5 -2 v4" {...line} />
          <path d="M-4 -24 h8" stroke={INK} strokeWidth={2} />
          <circle className="w-float" cx="0" cy="-34" r="4" fill="#ffd34d" {...line} strokeWidth={1.8} />
        </g>,
      )}
      {wrap(
        'shield',
        34,
        196,
        <g>
          <path d="M0 0 v-46" {...line} />
          <path d="M-24 -46 q24-34 48 0 q-8-6-12 0 q-6-6-12 0 q-6-6-12 0z" fill="#3a78c8" {...line} />
        </g>,
      )}
      {wrap(
        'flag',
        340,
        196,
        <g>
          <path d="M0 0 v-90" {...line} />
          <path className="w-sway" d="M0 -90 h-30 l7 10 -7 10 h30z" fill="#ffd34d" {...line} />
          <polygon points="-15,-86 -13.2,-80.5 -7.5,-80.5 -12,-77 -10.3,-71.5 -15,-74.8 -19.7,-71.5 -18,-77 -22.5,-80.5 -16.8,-80.5" fill="#c4553d" stroke="none" />
        </g>,
      )}
      {wrap(
        'trophy',
        250,
        196,
        <g>
          <ellipse cx="0" cy="1" rx="14" ry="3.5" fill="#000" opacity=".16" />
          <rect x="-8" y="-6" width="16" height="6" rx="1" fill="#8a7a5a" {...line} strokeWidth={2} />
          <path d="M-3 -6 v-10 h6 v10" fill="#cfd6d8" {...line} strokeWidth={2} />
          <path d="M-12 -34 h24 q0 18 -12 20 q-12 -2 -12 -20z" fill="#e5e9ea" {...line} />
          <path d="M-12 -30 q-9 0 -7 8 q2 5 8 5 M12 -30 q9 0 7 8 q-2 5 -8 5" fill="none" {...line} strokeWidth={2} />
          <path d="M-5 -30 l2 10" stroke="#fff" strokeWidth={2} opacity=".8" strokeLinecap="round" />
        </g>,
      )}
      {wrap(
        'balloons',
        0,
        0,
        <g className="w-float">
          {[
            [58, 84, '#ff8a6b'],
            [76, 72, '#ffd34d'],
            [40, 74, '#7fe0bf'],
          ].map(([x, y, c]) => (
            <g key={String(x)}>
              <path d={`M${x} ${Number(y) + 14} q-4 40 4 80`} stroke={INK} strokeWidth={1.2} fill="none" />
              <ellipse cx={x} cy={y} rx="9" ry="12" fill={String(c)} {...line} strokeWidth={2} />
            </g>
          ))}
        </g>,
      )}
      {wrap(
        'butterflies',
        150,
        110,
        <g>
          {[0, 1, 2].map((i) => (
            <g key={i} className="w-flutter" style={{ animationDelay: `${-i * 0.9}s` }} transform={`translate(${i * 26} ${i % 2 ? 14 : 0})`}>
              <path d="M0 0 q-9-10 -12-3 q-2 8 12 3 q14 5 12-3 q-3-7 -12 3z" fill={['#ff9ec4', '#ffd34d', '#7aa8ff'][i]} {...line} strokeWidth={1.6} />
            </g>
          ))}
        </g>,
      )}
    </g>
  )
}

/* ───────── Vecinos ───────── */

const NEIGHBOR_POS: Record<Neighbor['id'], number> = { granizo: 248, brownie: 296, 'don-preston': 58 }

function Neighbors({ ids }: { ids: Neighbor['id'][] }) {
  return (
    <g>
      {ids.map((id) => (
        <g key={id} className="w-float" style={{ animationDelay: `${id.length * 0.1}s` }}>
          <image href={`/characters/cutout/${id}.svg`} x={NEIGHBOR_POS[id]} y={199} width="40" height="40" />
        </g>
      ))}
    </g>
  )
}

/** Regalitos que dejaron los amigos al visitar: una flor o una estrella por visita. */
function Gifts({ kinds }: { kinds: VisitKind[] }) {
  return (
    <g>
      {kinds.slice(0, 6).map((k, i) => {
        const x = 128 + i * 20
        return k === 'flor' ? (
          <g key={i} transform={`translate(${x} 234)`}>
            <path d="M0 0 v-9" stroke="#1f6b43" strokeWidth={2} />
            <circle className="w-sway" cx="0" cy="-12" r="4.5" fill={['#ff9ec4', '#ffd34d', '#b08cff'][i % 3]} stroke={INK} strokeWidth={1.4} />
          </g>
        ) : (
          <polygon key={i} className="w-twinkle" style={{ animationDelay: `${i * 0.3}s` }} transform={`translate(${x} 226)`} points="0,-8 2.4,-2.5 8,-2.5 3.6,1 5.2,7 0,3.6 -5.2,7 -3.6,1 -8,-2.5 -2.4,-2.5" fill="#ffe066" stroke={INK} strokeWidth={1.2} />
        )
      })}
    </g>
  )
}

export interface SceneProps {
  stage: number
  extras: Extra[]
  night?: boolean
  className?: string
  compact?: boolean
  /** Días seguidos anotando (enciende el brasero) */
  streak?: number
  weather?: Weather
  season?: Season
  neighbors?: Neighbor['id'][]
  /** Color de techo elegido */
  roof?: string
  /** Objeto recién reclamado: aparece con animación */
  pop?: string
  /** Flores y estrellas que dejaron los amigos */
  gifts?: VisitKind[]
}

/** Cuánto cielo se recorta arriba en la versión compacta, según lo alta que sea la construcción de cada etapa. */
const COMPACT_TOP: Record<number, number> = { 1: 110, 2: 100, 3: 84, 4: 84, 5: 56, 6: 6, 7: 0 }

/** La escena del mundo de la persona. Cada etapa es un dibujo distinto, con luz, capas que se mueven y detalles vivos. */
export function WorldScene({ stage, extras, night = isNightNow(), className = '', compact = false, streak, weather = 'sun', season = null, neighbors = [], roof = ROOF_DEFAULT, pop, gifts = [] }: SceneProps): ReactNode {
  const top = compact ? (COMPACT_TOP[Math.min(stage, 7)] ?? 0) : 0
  const ref = useRef<SVGSVGElement>(null)

  // Parallax: las capas se desplazan un poco al tocar/mover y al hacer scroll (se apaga con "reducir movimiento")
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const set = (v: number) => el.style.setProperty('--par', String(Math.max(-1, Math.min(1, v))))
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      set(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1)
    }
    const onScroll = () => {
      const r = el.getBoundingClientRect()
      set(((r.top + r.height / 2) / Math.max(1, window.innerHeight)) * 2 - 1)
    }
    el.addEventListener('pointermove', onMove)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      el.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <svg ref={ref} viewBox={`0 ${top} 360 ${240 - top}`} role="img" aria-label="Tu mundo" className={`block h-auto w-full ${className}`}>
      <Sky night={night} weather={weather} />
      <BackExtras extras={extras} pop={pop} />
      <Ground night={night} />
      {stage === 1 && <Bench night={night} />}
      {stage === 2 && <Tent roof={roof} />}
      {stage === 3 && <House night={night} roof={roof} />}
      {stage === 4 && <House night={night} roof={roof} fence garden />}
      {stage === 5 && <House night={night} roof={roof} big car solar />}
      {stage === 6 && <Building night={night} roof={roof} />}
      {stage >= 7 && <Tower night={night} roof={roof} />}
      <SeasonDeco season={season} night={night} />
      <Extras extras={extras} pop={pop} />
      <Gifts kinds={gifts} />
      <Neighbors ids={neighbors} />
      {streak !== undefined && <StreakFire streak={streak} />}
    </svg>
  )
}
