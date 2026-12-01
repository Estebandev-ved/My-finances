import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/** Cuántas ventanas hay abiertas: el fondo solo se libera cuando se cierra la última. */
const stack: symbol[] = []
let openSheets = 0
let savedOverflow = ''

function lockPage() {
  if (openSheets++ === 0) {
    savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
}

function unlockPage() {
  if (--openSheets === 0) document.body.style.overflow = savedOverflow
}

/** Zona realmente visible: baja cuando sale el teclado, para que la ventana no quede tapada ni flotando. */
function useVisibleArea() {
  const [area, setArea] = useState<{ top: number; height: number } | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setArea({ top: vv.offsetTop, height: vv.height })
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  return area
}

/**
 * Hoja inferior modal: se cierra con el fondo, la X, Escape o arrastrando la barrita de arriba hacia abajo.
 * Se dibuja en <body> (portal) para que ninguna tarjeta animada o con transform la ancle a sí misma: siempre cubre la
 * pantalla entera. El título queda fijo arriba, el contenido se desplaza dentro y la página de atrás no se mueve.
 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const area = useVisibleArea()

  const [token] = useState(() => Symbol('sheet'))
  const panel = useRef<HTMLDivElement>(null)

  // Arrastrar la barrita o el título hacia abajo cierra la hoja, como en iOS/Android
  const [drag, setDrag] = useState(0)
  const [settling, setSettling] = useState(false)
  const [closing, setClosing] = useState(false)
  const grab = useRef<{ y: number; t: number } | null>(null)
  const onGrabDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button') || closing) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grab.current = { y: e.clientY, t: performance.now() }
    setSettling(false)
  }
  const onGrabMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (grab.current) setDrag(Math.max(0, e.clientY - grab.current.y))
  }
  const onGrabUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = grab.current
    if (!g) return
    grab.current = null
    const dy = Math.max(0, e.clientY - g.y)
    const speed = dy / Math.max(1, performance.now() - g.t)
    setSettling(true)
    if (dy > 110 || (dy > 50 && speed > 0.6)) {
      setClosing(true)
      window.setTimeout(onClose, 200)
    } else setDrag(0)
  }

  // Al abrir, el foco entra a la ventana; al cerrar, vuelve al botón que la abrió
  useEffect(() => {
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panel.current?.focus({ preventScroll: true })
    return () => {
      if (prev?.isConnected) prev.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    stack.push(token)
    lockPage()
    return () => {
      stack.splice(stack.indexOf(token), 1)
      unlockPage()
    }
  }, [token])

  // Escape cierra solo la ventana de arriba, no todas las que estén apiladas
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && stack[stack.length - 1] === token && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, token])

  // Con el teclado, Tab da vueltas dentro de la ventana y no se escapa al fondo (accesibilidad)
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !panel.current) return
    const items = [...panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null)
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === panel.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first.focus()
    }
  }

  // Al tocar un campo, se acerca a la vista una vez que el teclado terminó de subir
  const onFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    const el = e.target
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) return
    window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320)
  }

  return createPortal(
    <div
      className="fixed inset-x-0 z-50 flex items-end justify-center"
      style={area ? { top: area.top, height: area.height } : { top: 0, bottom: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        aria-label="Cerrar"
        tabIndex={-1}
        className={`absolute inset-0 bg-black/70 ${settling ? 'transition-opacity duration-200' : ''}`}
        style={{ opacity: closing ? 0 : 1 - Math.min(drag / 400, 0.6) }}
        onClick={onClose}
      />
      <div
        ref={panel}
        tabIndex={-1}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        className={`${drag || closing || settling ? '' : 'rise '}outline-none relative flex max-h-[92%] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-line bg-surface ${settling ? 'sheet-settle' : ''}`}
        style={drag || closing ? { transform: closing ? 'translateY(100%)' : `translateY(${drag}px)` } : undefined}
      >
        <div className="sheet-grip shrink-0" onPointerDown={onGrabDown} onPointerMove={onGrabMove} onPointerUp={onGrabUp} onPointerCancel={onGrabUp}>
        <div aria-hidden className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line" />
        <div className="flex items-center justify-between px-5 pb-1 pt-2">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button aria-label="Cerrar" onClick={onClose} className="flex size-11 items-center justify-center rounded-full bg-elevated text-muted">
            <X size={16} />
          </button>
        </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}
