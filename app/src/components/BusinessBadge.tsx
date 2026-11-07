import { createElement } from 'react'
import { iconFor } from '../lib/business'
import type { Business } from '../lib/db'
import { Avatar } from './Character'

/** Insignia redonda de un negocio: su personaje si es de los originales, o su ícono. */
export function BusinessBadge({ b, size = 40 }: { b: Pick<Business, 'icon' | 'character'>; size?: number }) {
  if (b.character) return <Avatar name={b.character} size={size} />
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full border-2 border-line bg-elevated text-brand-soft" style={{ width: size, height: size }}>
      {createElement(iconFor(b.icon), { size: Math.round(size * 0.5), strokeWidth: 1.8 })}
    </span>
  )
}
