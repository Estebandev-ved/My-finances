import { ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '../components/Scenes'
import { Sheet } from '../components/Sheet'
import { SkelList } from '../components/Skeletons'
import { SubPage } from '../components/SubPage'
import { addIdea, deleteIdea, IDEA_STATUS, setVote, useIdeas, useMyVotes } from '../lib/listen'
import { feel } from '../lib/feel'
import { useSession } from '../lib/session'

/** Buzón de ideas: cada quien propone y vota; lo más votado es lo que se construye primero. */
export function IdeasPage() {
  const session = useSession()
  const ideas = useIdeas()
  const [mine, setMine] = useMyVotes(session.uid, (ideas ?? []).map((i) => i.id))
  const [adding, setAdding] = useState(false)

  const toggle = async (id: string) => {
    const on = !mine.has(id)
    setMine((s) => {
      const next = new Set(s)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
    feel.pop()
    try {
      await setVote(id, session.uid, on)
    } catch {
      // No se pudo: se deshace la marca de la pantalla
      setMine((s) => {
        const next = new Set(s)
        if (on) next.delete(id)
        else next.add(id)
        return next
      })
    }
  }

  return (
    <SubPage
      title="Buzón de ideas"
      right={
        <button onClick={() => setAdding(true)} aria-label="Proponer una idea" className="flex size-11 items-center justify-center rounded-full bg-brand text-white active:scale-95">
          <Plus size={20} />
        </button>
      }
    >
      <p className="rise text-sm text-muted">Propón lo que te gustaría que tuviera Myfinance y vota las ideas de los demás. Lo más votado es lo que construimos primero.</p>

      {!ideas ? (
        <SkelList rows={4} />
      ) : ideas.length === 0 ? (
        <EmptyState who="cerdito-meta" bubble="¡Sé el primero en proponer!" title="Aún no hay ideas" text="Toca el + de arriba y cuéntanos qué te gustaría que hiciera la app." />
      ) : (
        <ul className="space-y-2.5">
          {ideas.map((i) => {
            const voted = mine.has(i.id)
            const st = IDEA_STATUS[i.status] ?? IDEA_STATUS.new
            return (
              <li key={i.id} className="rise flex items-start gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <button aria-label={voted ? 'Quitar mi voto' : 'Votar por esta idea'} aria-pressed={voted} onClick={() => void toggle(i.id)} className={`flex w-12 shrink-0 flex-col items-center rounded-xl border py-1.5 transition-transform active:scale-90 ${voted ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-elevated text-muted'}`}>
                  <ChevronUp size={18} />
                  <span className="tabular text-sm font-bold">{i.votes}</span>
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">{i.text}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${st.tone}`}>{st.label}</span>
                    <span>{i.uid === session.uid ? 'Tuya' : i.name.split(' ')[0]}</span>
                    {i.uid === session.uid && (
                      <button aria-label="Borrar mi idea" onClick={() => void deleteIdea(i.id)} className="ml-auto text-muted">
                        <Trash2 size={13} />
                      </button>
                    )}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {adding && <AddIdea onClose={() => setAdding(false)} />}
    </SubPage>
  )
}

function AddIdea({ onClose }: { onClose: () => void }) {
  const session = useSession()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      await addIdea(session.uid, session.name, text)
      onClose()
    } catch {
      setError('No se pudo publicar. Revisa tu conexión.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Proponer una idea" onClose={onClose}>
      <label htmlFor="idea" className="text-sm font-semibold">
        ¿Qué te gustaría que hiciera Myfinance?
      </label>
      <textarea id="idea" value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} rows={4} placeholder="Ej. Poder compartir los gastos con mi pareja" className="mt-1 w-full resize-none rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand" />
      <p className="text-right text-[10px] text-muted">{text.length}/300</p>
      {error && (
        <p role="alert" className="mt-1 text-sm text-expense">
          {error}
        </p>
      )}
      <button onClick={() => void send()} disabled={text.trim().length < 3 || busy} className="mt-3 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
        {busy ? 'Publicando…' : 'Publicar'}
      </button>
      <p className="mt-2 text-[11px] text-muted">Los demás verán tu idea y tu primer nombre, y podrán votarla.</p>
    </Sheet>
  )
}
