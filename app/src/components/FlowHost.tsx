import { useEffect } from 'react'
import { Character } from './Character'
import { FlowScene } from './FlowScene'
import { clearFlow, useFlow } from '../lib/flow'

/** Capa a pantalla completa que muestra cómo se mueve la plata. Se cierra sola o con un toque. */
export function FlowHost() {
  const ev = useFlow()
  useEffect(() => {
    if (!ev) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && clearFlow()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ev])
  if (!ev) return null

  return (
    <div role="dialog" aria-modal="true" aria-label="Movimiento de plata" onClick={clearFlow} className="fade-in fixed inset-0 z-[60] flex flex-col items-center justify-center bg-bg/90 px-6 backdrop-blur-md">
      <FlowScene key={ev.id} tone={ev.tone} amount={ev.amount} from={ev.from} to={ev.to} onDone={clearFlow} />
      <Character name="rufo" mood="happy" className="bob mt-4 w-24 rounded-2xl" />
      <p className="mt-3 text-xs text-muted">Toca para cerrar</p>
    </div>
  )
}
