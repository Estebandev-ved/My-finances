/** Esqueletos con la forma real de cada pantalla: la carga se siente como la pantalla que viene. */

export function SkelHome() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-[188px] rounded-3xl" />
      <div className="skeleton h-16 rounded-2xl" />
      <div className="grid grid-cols-2 gap-3">
        <div className="skeleton h-[92px] rounded-2xl" />
        <div className="skeleton h-[92px] rounded-2xl" />
      </div>
      <div className="skeleton h-[78px] rounded-2xl" />
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="skeleton h-[74px] rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

/** Lista de filas con ícono redondo, título y monto (Movimientos, Retos…). */
export function SkelList({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
          <div className="skeleton size-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-2/3 rounded-md" />
            <div className="skeleton h-2.5 w-1/3 rounded-md" />
          </div>
          <div className="skeleton h-3.5 w-16 rounded-md" />
        </div>
      ))}
    </div>
  )
}

/** Una tarjeta grande con un título y un par de líneas. */
export function SkelCard({ height = 112 }: { height?: number }) {
  return (
    <div className="rounded-3xl border border-line bg-surface p-4" style={{ minHeight: height }} aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-3.5 w-1/3 rounded-md" />
      <div className="skeleton mt-3 h-8 w-1/2 rounded-lg" />
      <div className="skeleton mt-3 h-2.5 w-full rounded-md" />
    </div>
  )
}
