import { useEffect, useState } from 'react'
import { tipAt } from '../lib/tips'
import type { CharacterName } from './Character'
import { Coin, Cutout } from './Scenes'
import { Glyph } from './Glyph'

const KINDS: Record<'think' | 'sync' | 'count', { who: CharacterName; label: string }> = {
  think: { who: 'rufo', label: 'Tití está pensando…' },
  sync: { who: 'cerdito-meta', label: 'Guardando tus datos…' },
  count: { who: 'don-preston', label: 'Contando tus billetes…' },
}

/**
 * Pantalla de carga con personaje recortado y un consejo que rota. `think` para la IA, `sync` para guardar o cargar
 * datos (las monedas caen en la alcancía), `count` para reportes. Con `compact` ocupa poco (dentro de una tarjeta).
 */
export function LoadingScene({ kind = 'sync', label, compact = false }: { kind?: 'think' | 'sync' | 'count'; label?: string; compact?: boolean }) {
  const { who, label: base } = KINDS[kind]
  const [tip, setTip] = useState(() => Math.floor(Math.random() * 100))

  useEffect(() => {
    const t = window.setInterval(() => setTip((n) => n + 1), 3400)
    return () => window.clearInterval(t)
  }, [])

  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'py-3' : 'py-8'}`} role="status" aria-live="polite">
      <div className={`relative ${compact ? 'mt-6' : 'mt-10'}`}>
        {kind === 'sync' &&
          [0, 1, 2].map((i) => (
            <span key={i} className="sc-fall absolute left-1/2 top-[-30px] z-10" style={{ marginLeft: (i - 1) * (compact ? 18 : 26) - 11, '--d': `${i * 0.5}s` } as React.CSSProperties} aria-hidden="true">
              <Coin size={compact ? 18 : 24} />
            </span>
          ))}
        <div className={kind === 'sync' ? 'sc-wiggle' : 'sc-hop-slow'}>
          <Cutout name={who} mood={kind === 'think' ? 'thinking' : 'neutral'} className={compact ? 'w-24' : 'w-40'} />
        </div>
        {kind === 'think' && (
          <span className="absolute -right-4 top-0 flex gap-1 rounded-full border-[3px] border-[#0B0B0D] bg-[#F7EEDA] px-2.5 py-2 shadow-[2px_2px_0_#0B0B0D]" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="dot size-1.5 rounded-full bg-[#0B0B0D]" style={{ animationDelay: `${i * 0.18}s` }} />
            ))}
          </span>
        )}
      </div>

      <div className="mt-4 h-3.5 w-48 overflow-hidden rounded-full border-[3px] border-[#0B0B0D] bg-elevated shadow-[2px_2px_0_#0B0B0D]" aria-hidden="true">
        <div className="sc-stripes h-full w-full rounded-full opacity-90" />
      </div>
      <p className="mt-3 font-display text-base font-bold">{label ?? base}</p>
      <p key={tip} className="fade-in mt-2 max-w-[17rem] text-xs leading-snug text-muted">
        <Glyph k="💡" size={13} className="mr-1 inline align-[-2px]" />
        {tipAt(tip)}
      </p>
    </div>
  )
}
