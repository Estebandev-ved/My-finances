import { useAutoAnimate } from '@formkit/auto-animate/react'

/**
 * Lista que anima sola cuando se agrega, borra o reordena un elemento (los demás se acomodan suavemente).
 * auto-animate ya apaga la animación si el sistema pide "reducir movimiento".
 * `as="div"` cuando los hijos no son <li>.
 */
export function AnimatedList({ as = 'ul', className, children }: { as?: 'ul' | 'div'; className?: string; children: React.ReactNode }) {
  const [ref] = useAutoAnimate<HTMLElement>({ duration: 220, easing: 'ease-out' })
  const Tag = as
  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {children}
    </Tag>
  )
}
