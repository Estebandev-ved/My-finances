import { Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { feel } from '../lib/feel'

/**
 * Fila que se desliza a la izquierda para borrar, como en las apps nativas.
 * El desplazamiento vertical sigue funcionando (touch-action: pan-y) y un toque normal no cuenta como deslizar.
 * Quien la use debe ofrecer "Deshacer", porque borra sin pedir confirmación.
 */
export function SwipeToDelete({ onDelete, label = 'Borrar', children }: { onDelete: () => void; label?: string; children: React.ReactNode }) {
  const [dx, setDx] = useState(0)
  const [settling, setSettling] = useState(false)
  const [gone, setGone] = useState(false)
  const start = useRef<{ x: number; y: number; w: number; locked: boolean } | null>(null)
  const swiped = useRef(false)

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    start.current = { x: e.clientX, y: e.clientY, w: e.currentTarget.offsetWidth, locked: false }
    swiped.current = false
    setSettling(false)
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = start.current
    if (!s) return
    const mx = e.clientX - s.x
    const my = e.clientY - s.y
    if (!s.locked) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return
      // Si el gesto es más vertical que horizontal, es scroll: lo soltamos
      if (Math.abs(my) > Math.abs(mx) || mx > 0) {
        start.current = null
        return
      }
      s.locked = true
      swiped.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    setDx(Math.min(0, mx))
  }
  const up = () => {
    const s = start.current
    start.current = null
    if (!s?.locked) return
    setSettling(true)
    if (-dx > Math.min(140, s.w * 0.4)) {
      feel.tick()
      setGone(true)
      setDx(-s.w)
      window.setTimeout(onDelete, 180)
    } else setDx(0)
  }

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-0 flex items-center justify-end gap-1.5 bg-expense pr-5 text-sm font-bold text-bg" style={{ opacity: Math.min(1, -dx / 60) }}>
        <Trash2 size={17} />
        {label}
      </div>
      <div
        className={`swipe-row relative bg-surface ${settling ? 'swipe-settle' : ''}`}
        style={dx ? { transform: `translateX(${dx}px)` } : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        // Tras deslizar, el clic que sigue no debe abrir el detalle
        onClickCapture={(e) => {
          if (swiped.current || gone) {
            e.stopPropagation()
            e.preventDefault()
            swiped.current = false
          }
        }}
      >
        {children}
      </div>
    </div>
  )
}
