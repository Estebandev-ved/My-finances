import NumberFlow from '@number-flow/react'

const COP = { style: 'currency', currency: 'COP', maximumFractionDigits: 0 } as const

/**
 * Monto en pesos que, al cambiar, hace rodar solo los dígitos que cambian (como un marcador).
 * Respeta "reducir movimiento" del sistema: ahí el número cambia sin animación.
 */
export function Money({ value, className }: { value: number; className?: string }) {
  return <NumberFlow value={Math.round(value)} locales="es-CO" format={COP} className={className} willChange />
}
