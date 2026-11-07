import { Link } from 'react-router-dom'
import { formatCop } from '../lib/format'
import { useGame, useSavedGame } from '../lib/game'
import { useWorld } from '../lib/world'
import { useWorldLife } from '../lib/worldLife'
import { ROOF_DEFAULT, WorldScene } from './WorldScene'

/** En el inicio: una ventanita a tu mundo, con la etapa en la que vas y lo que falta para la siguiente. */
export function WorldCard() {
  const world = useWorld()
  const game = useGame()
  const life = useWorldLife()
  const saved = useSavedGame()
  if (!world) return null
  const { stage, next, progress, extras, net, readyCount } = world

  return (
    <Link to="/mas/mundo" className="t-ink rise block overflow-hidden active:translate-x-[3px] active:translate-y-[3px]" aria-label={`Mi mundo: ${stage.name}${readyCount > 0 ? `, ${readyCount} por reclamar` : ''}`}>
      <WorldScene stage={stage.id} extras={extras} compact streak={game?.streak} weather={life.weather} season={life.season} neighbors={life.neighbors.map((n) => n.id)} roof={saved.roof || ROOF_DEFAULT} />
      <div className="flex items-center gap-3 p-3">
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold tracking-wider text-muted">
            MI MUNDO · ETAPA {stage.id}
            {readyCount > 0 && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[11px] text-white">{readyCount} por reclamar</span>}
          </span>
          <span className="block font-display text-base font-bold leading-tight">{stage.name}</span>
          {next ? <span className="block text-xs text-muted">Te faltan {formatCop(Math.max(0, next.from - net))} para «{next.name}»</span> : <span className="block text-xs text-income">¡Llegaste a la cima!</span>}
        </span>
        {next && (
          <span className="w-16 shrink-0">
            <span className="block h-2 overflow-hidden rounded-full bg-elevated">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.round(progress * 100)}%` }} />
            </span>
            <span className="tabular mt-0.5 block text-right text-xs text-muted">{Math.round(progress * 100)}%</span>
          </span>
        )}
      </div>
    </Link>
  )
}
