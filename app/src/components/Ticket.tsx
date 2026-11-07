import type { ReactNode } from 'react'

/**
 * Tarjeta tipo tiquete: un talón con ícono a la izquierda, línea punteada y dos muescas, como las entradas de cine
 * de las caricaturas. Se usa para lo que tiene fecha o cupo (el pago que viene, el resumen de la semana).
 */
export function Ticket({ stub, children, className = '' }: { stub: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`t-ticket flex items-stretch ${className}`}>
      <div className="flex w-[60px] shrink-0 items-center justify-center text-brand-soft">{stub}</div>
      <div className="t-ticket-cut" aria-hidden="true" />
      <div className="min-w-0 flex-1 py-3 pl-3.5 pr-4">{children}</div>
    </div>
  )
}
