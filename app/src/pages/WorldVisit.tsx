import { Flower2, Hand, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { LoadingScene } from '../components/LoadingScene'
import { SubPage } from '../components/SubPage'
import { ROOF_DEFAULT, WorldScene } from '../components/WorldScene'
import { STAGES, extrasFromIds } from '../lib/world'
import { getWorldView, leaveVisit, removeVisit, type VisitKind, type WorldView } from '../lib/worldVisit'
import { useSession } from '../lib/session'

const ACTIONS: { kind: VisitKind; label: string; Icon: typeof Hand; done: string }[] = [
  { kind: 'flor', label: 'Dejar una flor', Icon: Flower2, done: '¡Dejaste una flor en su mundo!' },
  { kind: 'estrella', label: 'Dejar una estrella', Icon: Star, done: '¡Dejaste una estrella en su mundo!' },
  { kind: 'saludo', label: 'Saludar', Icon: Hand, done: '¡Le avisaste que pasaste a saludar!' },
]

/** Visita al mundo de alguien de tus retos: solo se ve etapa, racha, nivel y objetos. Nunca plata. */
export function WorldVisitPage() {
  const { uid = '' } = useParams()
  const session = useSession()
  const [view, setView] = useState<WorldView | null | undefined>(undefined)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    getWorldView(uid)
      .then((v) => alive && setView(v))
      .catch(() => alive && setView(null))
    return () => {
      alive = false
    }
  }, [uid])

  if (view === undefined) {
    return (
      <SubPage title="Mundo de un amigo">
        <LoadingScene kind="count" label="Yendo a su mundo…" />
      </SubPage>
    )
  }
  if (view === null) {
    return (
      <SubPage title="Mundo de un amigo">
        <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted">Esta persona aún no comparte su mundo. Cuando lo active en Mi mundo, podrás visitarlo desde el ranking de un reto.</p>
      </SubPage>
    )
  }

  const mine = uid === session.uid
  const stage = STAGES[Math.min(STAGES.length, view.stage) - 1]
  const act = async (a: (typeof ACTIONS)[number]) => {
    setBusy(true)
    setMsg('')
    try {
      await leaveVisit(uid, session.uid, session.name, a.kind)
      setMsg(a.done)
    } catch {
      setMsg('No se pudo dejar la visita. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }
  const undo = async () => {
    setBusy(true)
    try {
      await removeVisit(uid, session.uid)
      setMsg('Quitaste tu visita.')
    } catch {
      setMsg('No se pudo quitar la visita.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <SubPage title={`Mundo de ${view.name}`}>
      <section className="rise t-ink overflow-hidden p-0">
        <WorldScene stage={view.stage} extras={extrasFromIds(view.items)} streak={view.streak} roof={view.roof || ROOF_DEFAULT} />
        <div className="p-4">
          <h2 className="font-display text-xl font-bold leading-tight">{stage.name}</h2>
          <p className="mt-1 text-sm text-ink/85">
            Nivel {view.level} · {view.streak > 0 ? `racha de ${view.streak} días` : 'sin racha hoy'} · {view.items.length} objetos
          </p>
        </div>
      </section>

      {!mine && (
        <section className="rise t-big space-y-3 p-4" style={{ animationDelay: '80ms' }}>
          <p className="text-sm">Deja algo bonito en su mundo. Solo cuenta una visita tuya: si dejas otra, reemplaza la anterior.</p>
          <div className="grid gap-2">
            {ACTIONS.map((a) => (
              <button key={a.kind} onClick={() => void act(a)} disabled={busy} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-brand py-3 font-display text-sm font-bold text-white disabled:opacity-60 active:scale-[0.98]">
                <a.Icon size={17} /> {a.label}
              </button>
            ))}
          </div>
          <button onClick={() => void undo()} disabled={busy} className="min-h-11 text-xs text-muted underline">
            Quitar mi visita
          </button>
          {msg && (
            <p role="status" className="text-sm text-income">
              {msg}
            </p>
          )}
        </section>
      )}

      <p className="text-center text-[11px] text-muted">Aquí nunca se ve plata: solo la etapa, la racha, el nivel y los objetos que esa persona decidió compartir.</p>
    </SubPage>
  )
}
