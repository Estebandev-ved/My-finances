import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

/** Pantalla dentro de "Más": título con botón para volver. */
export function SubPage({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="rise flex items-center gap-3">
        <Link to="/mas" aria-label="Volver a Más" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-muted">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="flex-1 font-display text-2xl font-bold">{title}</h1>
        {right}
      </header>
      {children}
    </div>
  )
}
