import { useEffect } from 'react'
import { ReleaseView } from '../components/WhatsNew'
import { SubPage } from '../components/SubPage'
import { markChangelogSeen, RELEASES } from '../lib/changelog'

/** Todas las novedades de la app, de la más nueva a la más vieja. */
export function NovedadesPage() {
  useEffect(() => markChangelogSeen(), [])
  return (
    <SubPage title="Novedades">
      <p className="rise text-sm text-muted">Aquí te contamos cada vez que Myfinance cambia o trae algo nuevo, y cómo usarlo.</p>
      <div className="space-y-8">
        {RELEASES.map((r) => (
          <ReleaseView key={r.id} release={r} />
        ))}
      </div>
    </SubPage>
  )
}
