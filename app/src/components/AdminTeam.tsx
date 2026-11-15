import { onSnapshot } from 'firebase/firestore'
import { Trash2, UserCog } from 'lucide-react'
import { useEffect, useState } from 'react'
import { addAdmin, adminKey, adminsCol, removeAdmin, validAdminEmail } from '../lib/admins'

/** Solo para el dueño: nombrar a otra persona administradora escribiendo su correo. */
export function AdminTeam({ ownerEmail }: { ownerEmail: string }) {
  const [list, setList] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(
    () =>
      onSnapshot(
        adminsCol(),
        (s) => setList(s.docs.map((d) => d.id).sort()),
        () => setMsg({ ok: false, text: 'No se pudo leer la lista de administradores.' }),
      ),
    [],
  )

  const add = async () => {
    if (!validAdminEmail(email)) return setMsg({ ok: false, text: 'Escribe un correo válido, por ejemplo nombre@gmail.com.' })
    if (adminKey(email) === adminKey(ownerEmail)) return setMsg({ ok: false, text: 'Ese correo ya es el del dueño.' })
    setBusy(true)
    setMsg(null)
    try {
      await addAdmin(email, ownerEmail)
      setMsg({ ok: true, text: `${adminKey(email)} ya es administrador/a. Verá el panel la próxima vez que abra la app con ese correo verificado.` })
      setEmail('')
    } catch {
      setMsg({ ok: false, text: 'No se pudo guardar. Revisa tu conexión.' })
    }
    setBusy(false)
  }

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <UserCog size={16} className="text-brand-soft" /> Administradores
      </h2>
      <p className="mt-1 text-xs text-muted">Quien nombres aquí podrá entrar a este panel y ver lo mismo que tú (perfiles y cifras compartidas, nunca los respaldos). Solo tú puedes añadir o quitar administradores.</p>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void add()
        }}
      >
        <input
          type="email"
          inputMode="email"
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="correo@ejemplo.com"
          aria-label="Correo de la nueva persona administradora"
          className="min-w-0 flex-1 rounded-xl border border-line bg-elevated px-3 py-2 text-sm"
        />
        <button type="submit" disabled={busy || !email.trim()} className="shrink-0 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
          Dar admin
        </button>
      </form>

      {msg && (
        <p role={msg.ok ? 'status' : 'alert'} className={`mt-2 text-xs ${msg.ok ? 'text-income' : 'text-expense'}`}>
          {msg.text}
        </p>
      )}

      <ul className="mt-3 space-y-1.5">
        <li className="flex items-center justify-between rounded-xl bg-elevated px-3 py-2 text-sm">
          <span className="min-w-0 truncate">{adminKey(ownerEmail)}</span>
          <span className="shrink-0 text-[11px] font-semibold text-muted">Dueño</span>
        </li>
        {list.map((e) => (
          <li key={e} className="flex items-center justify-between gap-2 rounded-xl bg-elevated px-3 py-2 text-sm">
            <span className="min-w-0 truncate">{e}</span>
            <button
              aria-label={`Quitar admin a ${e}`}
              onClick={() => {
                if (window.confirm(`¿Quitarle el acceso de administrador a ${e}?`)) void removeAdmin(e).catch(() => setMsg({ ok: false, text: 'No se pudo quitar. Revisa tu conexión.' }))
              }}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-muted"
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
