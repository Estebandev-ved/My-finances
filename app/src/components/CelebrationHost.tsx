import { useEffect } from 'react'
import { useAvatar } from '../lib/avatar'
import { clearCelebration, useCelebration } from '../lib/celebrate'
import { UserAvatar } from './UserAvatar'

const COLORS = ['#e5253b', '#ffc533', '#2dd4a0', '#7c4dff', '#ff8a1f', '#4aa8ff']

/** Confeti y mensaje a pantalla completa. Se cierra solo o con un toque. */
export function CelebrationHost() {
  const c = useCelebration()
  const { cfg } = useAvatar()

  useEffect(() => {
    if (!c) return
    const t = window.setTimeout(clearCelebration, 3800)
    return () => window.clearTimeout(t)
  }, [c])

  useEffect(() => {
    if (!c) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && clearCelebration()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [c])

  if (!c) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={c.title} onClick={clearCelebration} className="fade-in fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-bg/85 px-6 text-center backdrop-blur-md">
      {Array.from({ length: 44 }, (_, i) => (
        <span
          key={`${c.id}-${i}`}
          className="confetti pointer-events-none absolute top-0 rounded-[2px]"
          style={
            {
              left: `${(i * 97) % 100}%`,
              width: 6 + (i % 3) * 2,
              height: 9 + (i % 4) * 2,
              background: COLORS[i % COLORS.length],
              '--x': `${((i * 41) % 120) - 60}px`,
              '--r': `${360 + ((i * 47) % 540)}deg`,
              '--t': `${2.2 + (i % 5) * 0.3}s`,
              '--w': `${(i % 8) * 0.08}s`,
            } as React.CSSProperties
          }
        />
      ))}
      <div className="pop">
        <UserAvatar config={cfg} size={150} mood="happy" level={c.level} animate />
      </div>
      <p className="rise mt-6 font-display text-3xl font-bold">{c.title}</p>
      <p className="rise mt-1 text-lg text-brand-soft" style={{ animationDelay: '120ms' }}>
        {c.subtitle}
      </p>
      <p className="mt-8 text-xs text-muted">Toca para seguir</p>
    </div>
  )
}
