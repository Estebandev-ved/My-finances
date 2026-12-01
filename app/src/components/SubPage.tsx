import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

/** Pantalla interna: título con botón para volver (por defecto a "Más"). */
export function SubPage({ title, right, back = '/mas', children }: { title: string; right?: React.ReactNode; back?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="rise flex items-center gap-3">
        <Link to={back} aria-label="Volver" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-muted">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="flex-1 font-display text-2xl font-bold">{title}</h1>
        {right}
      </header>
      {children}
    </div>
  )
}
