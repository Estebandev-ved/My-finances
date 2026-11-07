import { useState } from 'react'
import { joinWaitlist } from '../lib/waitlist'
import { Sheet } from './Sheet'
import { Glyph } from './Glyph'

const field = 'mt-1 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand'

/** Para quien aún no tiene código de invitación: se apunta y le escribimos cuando haya cupo. */
export function WaitlistSheet({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const valid = name.trim().length > 0 && /^\S+@\S+\.\S+$/.test(email.trim())

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      await joinWaitlist(name, email)
      setOk(true)
    } catch {
      setError('No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Lista de espera" onClose={onClose}>
      {ok ? (
        <>
          <p className="flex items-center gap-2 text-lg font-bold">¡Listo, quedaste apuntado! <Glyph k="🎉" size={22} /></p>
          <p className="mt-2 text-sm text-muted">Cuando haya cupo te escribimos al correo con tu código de invitación.</p>
          <button onClick={onClose} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white">
            Cerrar
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">Estamos probando Myfinance con un grupo pequeño. Déjanos tu nombre y correo y te avisamos cuando abramos más cupos.</p>
          <label htmlFor="wl-name" className="mt-4 block text-xs text-muted">
            ¿Cómo te llamas?
          </label>
          <input id="wl-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="given-name" placeholder="Tu nombre" className={field} />
          <label htmlFor="wl-email" className="mt-3 block text-xs text-muted">
            Correo
          </label>
          <input id="wl-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} autoComplete="email" inputMode="email" placeholder="tucorreo@gmail.com" className={field} />
          {error && (
            <p role="alert" className="mt-3 text-sm text-expense">
              {error}
            </p>
          )}
          <button onClick={() => void send()} disabled={!valid || busy} className="mt-5 w-full rounded-2xl bg-brand py-3 font-display font-bold text-white disabled:bg-elevated disabled:text-muted">
            {busy ? 'Guardando…' : 'Apuntarme'}
          </button>
          <p className="mt-2 text-xs text-muted">Usamos tu correo solo para avisarte del cupo. No lo compartimos con nadie.</p>
        </>
      )}
    </Sheet>
  )
}
