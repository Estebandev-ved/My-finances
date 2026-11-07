import { Check, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { feel } from '../lib/feel'
import { formatCop } from '../lib/format'
import { prefersReducedMotion, type FlowNode } from '../lib/flow'

const DUR = 850
const STAGGER = 95

interface P {
  x: number
  y: number
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const bezier = (a: P, b: P, c: P, t: number): P => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * b.x + t * t * c.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * b.y + t * t * c.y,
})

interface Props {
  tone: 'transfer' | 'in' | 'out'
  amount: number
  from?: FlowNode
  to?: FlowNode
  /** Se llama cuando las monedas ya llegaron y pasó un instante para verlo */
  onDone?: () => void
}

/**
 * La plata viaja en monedas de una cuenta a otra (o entra / sale) y los saldos cambian a medida que llegan.
 * Todo es DOM + requestAnimationFrame: sin librerías. Con "reducir movimiento" muestra el resultado directo.
 */
export function FlowScene({ tone, amount, from, to, onDone }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const fromEl = useRef<HTMLDivElement>(null)
  const toEl = useRef<HTMLDivElement>(null)
  const coins = useRef<(HTMLSpanElement | null)[]>([])
  const doneRef = useRef(onDone)
  const n = Math.min(14, Math.max(5, Math.round(Math.log10(Math.max(amount, 10)) * 2.2)))
  const [still] = useState(prefersReducedMotion)
  const [departed, setDeparted] = useState(0)
  const [landed, setLanded] = useState(0)
  const [hit, setHit] = useState(0)
  const done = landed >= n

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    if (still) {
      // Sin movimiento: los saldos cambian poco a poco, pero nada vuela por la pantalla
      let step = 0
      let end = 0
      const iv = window.setInterval(() => {
        step++
        setDeparted(Math.min(n, Math.round((step / 6) * n)))
        setLanded(Math.min(n, Math.round((step / 6) * n)))
        if (step >= 6) {
          window.clearInterval(iv)
          end = window.setTimeout(() => doneRef.current?.(), 1200)
        }
      }, 110)
      return () => {
        window.clearInterval(iv)
        window.clearTimeout(end)
      }
    }
    const b = box.current
    if (!b) return
    const br = b.getBoundingClientRect()
    // Las monedas salen y aterrizan por el borde de las tarjetas, sin taparles el texto
    const edge = (el: HTMLElement | null, side: 'top' | 'bottom', fallback: P): P => {
      if (!el) return fallback
      const r = el.getBoundingClientRect()
      return { x: r.left - br.left + r.width / 2, y: (side === 'top' ? r.top + 4 : r.bottom - 4) - br.top }
    }
    const w = br.width
    const p0 = from ? edge(fromEl.current, tone === 'out' ? 'top' : 'bottom', { x: w / 2, y: 40 }) : { x: w / 2, y: -30 }
    const p2 = to ? edge(toEl.current, 'top', { x: w / 2, y: br.height - 40 }) : { x: w + 40, y: -40 }
    const mid = { x: (p0.x + p2.x) / 2, y: (p0.y + p2.y) / 2 }
    const ctrl: P = tone === 'transfer' ? { x: mid.x + w * 0.42, y: mid.y } : tone === 'in' ? { x: mid.x - 30, y: mid.y - 10 } : { x: mid.x + 20, y: Math.min(p0.y, p2.y) - 60 }

    const t0 = performance.now()
    let dep = 0
    let lan = 0
    let raf = 0
    let timer = 0
    const frame = (now: number) => {
      const el = now - t0
      let d = 0
      let l = 0
      for (let i = 0; i < n; i++) {
        const node = coins.current[i]
        if (!node) continue
        const t = (el - i * STAGGER) / DUR
        if (t < 0) {
          node.style.opacity = '0'
          continue
        }
        d++
        if (t >= 1) {
          node.style.opacity = '0'
          l++
          continue
        }
        const jx = ((i * 37) % 31) - 15
        const e = ease(t)
        const pt = bezier({ x: p0.x + jx, y: p0.y }, { x: ctrl.x + jx, y: ctrl.y }, { x: p2.x + jx * 0.3, y: p2.y }, e)
        const scale = 0.75 + 0.45 * Math.sin(Math.PI * e)
        const spin = Math.max(0.25, Math.abs(Math.cos(t * Math.PI * 3)))
        node.style.opacity = tone === 'out' && t > 0.7 ? String(1 - (t - 0.7) / 0.3) : '1'
        node.style.transform = `translate3d(${pt.x - 13}px, ${pt.y - 13}px, 0) scale(${scale * spin}, ${scale})`
      }
      if (d !== dep) {
        dep = d
        setDeparted(d)
      }
      if (l !== lan) {
        lan = l
        setLanded(l)
        setHit((h) => h + 1)
      }
      if (l < n) raf = requestAnimationFrame(frame)
      else {
        if (tone === 'transfer') feel.coin()
        timer = window.setTimeout(() => doneRef.current?.(), 1100)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [still, n, tone, from, to])

  const val = (node: FlowNode, frac: number) => node.before + (node.after - node.before) * frac
  const sign = tone === 'out' ? '−' : tone === 'in' ? '+' : ''
  const amountTone = tone === 'out' ? 'text-expense' : tone === 'in' ? 'text-income' : 'text-ink'

  const pos = {
    transfer: { from: 'top-0', to: 'bottom-0' },
    in: { from: '', to: 'bottom-6' },
    out: { from: 'bottom-6', to: '' },
  }[tone]

  return (
    <div className="w-full">
      <div className="relative z-20 text-center">
        <p className={`tabular font-display text-4xl font-bold ${amountTone}`}>
          {sign}
          {formatCop(amount)}
        </p>
        <p className="mt-1 h-5 text-sm text-muted">{done ? (tone === 'transfer' ? '¡Plata movida!' : '¡Listo!') : tone === 'transfer' ? 'Moviendo tu plata…' : tone === 'in' ? 'Entrando a tu cuenta…' : 'Saliendo de tu cuenta…'}</p>
      </div>

      <div ref={box} className="relative mx-auto mt-4 h-[360px] w-full max-w-xs" aria-hidden="true">
        {from && (
          <div ref={fromEl} className={`absolute left-1/2 -translate-x-1/2 ${pos.from}`}>
            <NodeCard label={from.label} value={val(from, departed / n)} caption={tone === 'transfer' ? 'Sale de' : 'Cuenta'} hit={0} check={done && tone === 'out'} />
          </div>
        )}
        {to && (
          <div ref={toEl} className={`absolute left-1/2 -translate-x-1/2 ${pos.to}`}>
            <NodeCard label={to.label} value={val(to, landed / n)} caption={tone === 'transfer' ? 'Llega a' : 'Cuenta'} hit={hit} check={done} />
          </div>
        )}
        {!still &&
          Array.from({ length: n }, (_, i) => (
            <span
              key={i}
              ref={(el) => {
                coins.current[i] = el
              }}
              className="pointer-events-none absolute left-0 top-0 z-10 flex size-[26px] items-center justify-center rounded-full border border-[#b8791a] bg-[radial-gradient(circle_at_30%_30%,#ffe08a,#f5a524_60%,#c47d0e)] font-display text-xs font-black text-[#7a4a05] opacity-0 shadow-[0_2px_8px_rgb(245_165_36/0.45)]"
              style={{ willChange: 'transform' }}
            >
              $
            </span>
          ))}
      </div>
    </div>
  )
}

function NodeCard({ label, value, caption, hit, check }: { label: string; value: number; caption: string; hit: number; check: boolean }) {
  return (
    <div className="relative flex w-60 items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-[0_8px_30px_rgb(0_0_0/0.45)]">
      {hit > 0 && <span key={hit} className="ring pointer-events-none absolute inset-0 rounded-2xl" />}
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-elevated text-brand-soft">
        <Wallet size={22} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold tracking-wider text-muted">{caption.toUpperCase()}</span>
        <span className="block truncate text-sm font-semibold">{label}</span>
        <span className="tabular block font-display text-base font-bold">{formatCop(value)}</span>
      </span>
      {check && (
        <span className="pop absolute -right-2 -top-2 flex size-8 items-center justify-center rounded-full bg-income text-bg shadow-lg">
          <Check size={18} strokeWidth={3} />
        </span>
      )}
    </div>
  )
}
